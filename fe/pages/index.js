import Head from "next/head";
import Image from "next/image";
import { Geist, Geist_Mono } from "next/font/google";
import styles from "@/styles/Home.module.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function Home() {
  return (
    <div className="flex h-screen items-center justify-center bg-blue-500">
      <h1 className="text-4xl font-bold text-white">
        Tailwind CSS Berhasil! 🚀
      </h1>
    </div>
  );
}
