import "./globals.css";

export const metadata = { title: "AI Travel Planner" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer>© {new Date().getFullYear()} Sakshi Kripalani. All rights reserved.</footer>
      </body>
    </html>
  );
}