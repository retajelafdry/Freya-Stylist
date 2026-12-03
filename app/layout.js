import "./globals.css";

export const metadata = {
  title: "Freya — Virtual Stylist",
  description: "Wardrobe management, outfit planning, and styling studio.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}