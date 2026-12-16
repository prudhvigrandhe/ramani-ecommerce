
import { NextRequest, NextResponse } from "next/server";

import { razorpay } from "@/lib/razorpay";
import { supabase } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabase-admin";

type CartItemRequest = {
  id: number;
  size: string;
  quantity: number;
};

type CustomerDetails = {
  customerName: string;
  phone: string;
  email?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const cartItems: CartItemRequest[] = body.cartItems;
    const customer: CustomerDetails = body.customer;

    // 1. Basic validation
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json(
        { error: "Cart is empty" },
        { status: 400 }
      );
    }

    if (!customer || typeof customer !== "object") {
      return NextResponse.json(
        { error: "Customer details are required" },
        { status: 400 }
      );
    }

    // 2. Validate customer details
    if (
      typeof customer.customerName !== "string" ||
      !customer.customerName.trim()
    ) {
      return NextResponse.json(
        { error: "Customer name is required." },
        { status: 400 }
      );
    }

    if (
      typeof customer.phone !== "string" ||
      !/^[0-9]{10}$/.test(customer.phone)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    if (
      customer.email &&
      (typeof customer.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (
      typeof customer.addressLine1 !== "string" ||
      !customer.addressLine1.trim()
    ) {
      return NextResponse.json(
        { error: "Address is required." },
        { status: 400 }
      );
    }

    if (
      typeof customer.city !== "string" ||
      !customer.city.trim()
    ) {
      return NextResponse.json(
        { error: "City is required." },
        { status: 400 }
      );
    }

    if (
      typeof customer.state !== "string" ||
      !customer.state.trim()
    ) {
      return NextResponse.json(
        { error: "State is required." },
        { status: 400 }
      );
    }

    if (
      typeof customer.pincode !== "string" ||
      !/^[0-9]{6}$/.test(customer.pincode)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid 6-digit pincode." },
        { status: 400 }
      );
    }

    // 3. Validate cart items
    for (const item of cartItems) {
      if (
        !item ||
        !Number.isSafeInteger(item.id) ||
        item.id <= 0 ||
        typeof item.size !== "string" ||
        !item.size.trim() ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return NextResponse.json(
          { error: "Invalid cart item" },
          { status: 400 }
        );
      }
    }

    // 4. Normalize duplicate product + size entries
    const normalizedCartMap = new Map<string, CartItemRequest>();

    for (const item of cartItems) {
      const key = `${item.id}::${item.size}`;
      const existing = normalizedCartMap.get(key);

      if (existing) {
        existing.quantity += item.quantity;

        if (!Number.isSafeInteger(existing.quantity)) {
          return NextResponse.json(
            { error: "Invalid cart quantity." },
            { status: 400 }
          );
        }
      } else {
        normalizedCartMap.set(key, {
          id: item.id,
          size: item.size,
          quantity: item.quantity,
        });
      }
    }

    const normalizedCartItems = Array.from(
      normalizedCartMap.values()
    );

    // 5. Get unique product IDs
    const productIds = [
      ...new Set(normalizedCartItems.map((item) => item.id)),
    ];

    // 6. Fetch published products from Supabase
    const { data: products, error: productsError } =
      await supabase
        .from("products")
        .select(
          "id, name, price, image, available_sizes, size_stock"
        )
        .in("id", productIds)
        .eq("is_published", true);

    if (productsError) {
      console.error("PRODUCT FETCH ERROR:", productsError);

      return NextResponse.json(
        { error: "Unable to verify products" },
        { status: 500 }
      );
    }

    if (!products || products.length !== productIds.length) {
      return NextResponse.json(
        { error: "One or more products are no longer available." },
        { status: 400 }
      );
    }

    let subtotal = 0;
    const verifiedItems = [];

    // 7. Validate size, stock and database price
    for (const item of normalizedCartItems) {
      const product = products.find(
        (product) => product.id === item.id
      );

      if (!product) {
        return NextResponse.json(
          { error: "One or more products are no longer available." },
          { status: 400 }
        );
      }

      const availableSizes = product.available_sizes || [];

      if (!availableSizes.includes(item.size)) {
        return NextResponse.json(
          {
            error: "SIZE_NOT_AVAILABLE",
            items: [{
              id: product.id,
              size: item.size,
              name: product.name,
            }],
          },
          { status: 400 }
        );
      }

      const sizeStock = product.size_stock || {};
      const availableStock = Number(sizeStock[item.size] ?? 0);

      if (!Number.isSafeInteger(availableStock) || availableStock <= 0) {
        return NextResponse.json(
          {
            error: "OUT_OF_STOCK",
            items: [{
              id: product.id,
              size: item.size,
              name: product.name,
              availableStock: 0,
            }],
          },
          { status: 400 }
        );
      }

      if (item.quantity > availableStock) {
        return NextResponse.json(
          {
            error: "INSUFFICIENT_STOCK",
            items: [{
              id: product.id,
              size: item.size,
              name: product.name,
              requestedQuantity: item.quantity,
              availableStock,
            }],
          },
          { status: 400 }
        );
      }

      const price = Number(product.price);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isSafeInteger(Math.round(price * 100))
      ) {
        console.error("INVALID PRODUCT PRICE:", product.id);

        return NextResponse.json(
          { error: "Invalid product price." },
          { status: 400 }
        );
      }

      subtotal += price * item.quantity;

      if (!Number.isFinite(subtotal)) {
        return NextResponse.json(
          { error: "Invalid order amount." },
          { status: 400 }
        );
      }

      verifiedItems.push({
        id: product.id,
        name: product.name,
        image: product.image,
        price,
        quantity: item.quantity,
        size: item.size,
      });
    }

    // 8. Calculate final amount
    const shipping = subtotal < 1999 ? 100 : 0;
    const tax = 0;
    const total = subtotal + shipping + tax;
    const amountInPaise = Math.round(total * 100);

    if (
      !Number.isFinite(total) ||
      total <= 0 ||
      !Number.isSafeInteger(amountInPaise) ||
      amountInPaise <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid order amount." },
        { status: 400 }
      );
    }

    // 9. Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `ramani_${Date.now()}`,
      notes: {
        item_count: String(verifiedItems.length),
      },
    });

    // 10. Save payment attempt
    const { error: attemptError } = await supabaseAdmin
      .from("payment_attempts")
      .insert({
        razorpay_order_id: razorpayOrder.id,
        amount: amountInPaise,
        currency: "INR",
        customer: {
          customerName: customer.customerName.trim(),
          phone: customer.phone,
          email: customer.email?.trim() || "",
          addressLine1: customer.addressLine1.trim(),
          addressLine2: customer.addressLine2?.trim() || "",
          city: customer.city.trim(),
          state: customer.state.trim(),
          pincode: customer.pincode,
        },
        items: verifiedItems,
        status: "created",
      });

    if (attemptError) {
      console.error("PAYMENT ATTEMPT INSERT ERROR:", {
        razorpayOrderId: razorpayOrder.id,
        error: attemptError,
      });

      // Razorpay orders cannot be deleted.
      // Do not return an unusable order to the customer.
      return NextResponse.json(
        {
          error: "Unable to initialize payment. Please try again.",
        },
        { status: 500 }
      );
    }

    // 11. Return Razorpay information to frontend
    return NextResponse.json({
      success: true,
      razorpayOrderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: "INR",
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      subtotal,
      shipping,
      tax,
      total,
    });
  } catch (error) {
    console.error("RAZORPAY CREATE ORDER ERROR:", error);

    return NextResponse.json(
      { error: "Unable to create payment order" },
      { status: 500 }
    );
  }
}
