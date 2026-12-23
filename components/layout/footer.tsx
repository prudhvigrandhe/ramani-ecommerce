
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[#EAE0DB] bg-[#FBF6F1]">
      <div className="mx-auto max-w-[1600px] px-6 py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold tracking-wide text-[#5B214B]">
              RAMANI
            </h2>

            <p className="mt-5 max-w-md leading-7 text-gray-600">
            Discover elegant women&apos;s fashion designed for every occasion.
              From timeless sarees to stylish kurta sets, beautiful dresses and
              everyday essentials, Ramani brings quality, comfort and confidence
              together.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-3 text-gray-700">
                <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-[#5B214B]" />
                <span>
                  Kanaka Durga Colony, Nalgonda, 508001,
                  Telangana, India
                </span>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <Phone aria-hidden="true" className="h-5 w-5 shrink-0 text-[#5B214B]" />
                <span>+91 7330682554</span>
              </div>

              <div className="flex items-center gap-3 text-gray-700">
                <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-[#5B214B]" />
                <span>ramaniclothing04@gmail.com</span>
              </div>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-gray-900">Shop</h3>
            <ul className="space-y-3 text-gray-600">
              <li><Link href="/products?category=dresses" className="hover:text-[#5B214B]">Dresses</Link></li>
              <li><Link href="/products?category=sarees" className="hover:text-[#5B214B]">Sarees</Link></li>
              <li><Link href="/products?category=kurta sets" className="hover:text-[#5B214B]">Kurta Sets</Link></li>
              <li><Link href="/products?category=tops" className="hover:text-[#5B214B]">Tops</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-gray-900">Customer Care</h3>
            <ul className="space-y-3 text-gray-600">
              <li><Link href="/contact" className="hover:text-[#5B214B]">Contact Us</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-[#5B214B]">Shipping Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#5B214B]">Return & Refund Policy</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-[#5B214B]">Cancellation Policy</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-gray-900">Policies</h3>
            <ul className="space-y-3 text-gray-600">
              <li><Link href="/privacy" className="hover:text-[#5B214B]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#5B214B]">Terms & Conditions</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-gray-900">Company</h3>
            <ul className="space-y-3 text-gray-600">
              <li><Link href="/about" className="hover:text-[#5B214B]">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-[#5B214B]">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="my-10 border-t border-gray-200" />

        {/* Bottom */}
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <p className="text-center text-sm text-gray-500">
            © {new Date().getFullYear()} Ramani. All Rights Reserved.
          </p>

          <div className="flex items-center gap-4">
            <a
              href="https://www.instagram.com/ramani.ethnics/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Ramani Ethnics on Instagram"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow transition-all duration-300 hover:-translate-y-1 hover:bg-gradient-to-r hover:from-pink-500 hover:to-purple-500 hover:text-white"
            >
              <FaInstagram aria-hidden="true" size={18} />
            </a>

            <a
              href="https://wa.me/917330682554"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Ramani Ethnics on WhatsApp"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow transition-all duration-300 hover:-translate-y-1 hover:bg-green-500 hover:text-white"
            >
              <FaWhatsapp aria-hidden="true" size={18} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
