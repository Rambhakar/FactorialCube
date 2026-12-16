
import { Outlet } from "react-router-dom";
import Navbar from "../components/website/Navbar";
import Footer from "../components/website/Footer";

export default function WebsiteLayout() {
   return (
      <>
         <Navbar />
         <main>
            <Outlet />
         </main>
         <Footer />
      </>
   );
}
