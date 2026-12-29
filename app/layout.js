import "./globals.css";

export const metadata = {
  title: "AI Travel Planner",
  description: "Plan day-by-day trips with AI, map every stop, and download your itinerary as a PDF.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer>
          <span>AI Travel Planner</span>
          <span className="footer-sep" aria-hidden="true">·</span>
          <span>© {new Date().getFullYear()} Sakshi Kripalani. All rights reserved.</span>
        </footer>
      </body>
    </html>
  );
}
