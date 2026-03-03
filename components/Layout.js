import Header from "./Header";
import Footer from "./Footer";

export default function Layout({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-zinc-950">
      <Header />
      <main className="flex-grow">{children}</main>
      <Footer />
    </div>
  );
}

