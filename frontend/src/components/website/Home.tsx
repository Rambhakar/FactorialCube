
import Hero from "./Hero";
import About from "./About";
import Services from "./Services";
import Portfolio from "./Portfolio";
import Process from "./Process";
import Pricing from "./Pricing";
import Certificates from "./Certificates";
// import Testimonials from "./Testimonials";
import Contact from "./Contact";

export default function Home() {
   return (
      <>
         <Hero />
         <About />
         <Services />
         <Portfolio />
         <Process />
         <Pricing />
         <Certificates />
         {/* <Testimonials /> */}
         <Contact />
      </>
   );
}
