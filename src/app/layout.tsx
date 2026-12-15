import "~/styles/globals.css";
export const metadata = {
  title: "Scanners · Job matches",
  icons: { icon: "/scan.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
