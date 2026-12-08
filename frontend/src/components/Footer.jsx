import { Link } from 'react-router-dom';
import { TruckIcon } from './icons';

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div>
          <div className="f-brand">
            <span className="brand-badge"><TruckIcon size={18} /></span>
            Swift Parcel
          </div>
          <p>
            Fast, reliable courier booking and tracking across India.
            Standard and express services with live status updates at every hub.
          </p>
        </div>
        <div>
          <h4>Services</h4>
          <ul>
            <li><Link to="/book">Book a parcel</Link></li>
            <li><Link to="/my-parcels">Track my parcels</Link></li>
            <li>Express delivery</li>
            <li>Hub network</li>
          </ul>
        </div>
        <div>
          <h4>Company</h4>
          <ul>
            <li>About us</li>
            <li>Careers</li>
            <li>Press</li>
            <li>Sustainability</li>
          </ul>
        </div>
        <div>
          <h4>Help</h4>
          <ul>
            <li>Contact support</li>
            <li>FAQs</li>
            <li>Shipping guide</li>
            <li>Terms &amp; privacy</li>
          </ul>
        </div>
      </div>
      <div className="footer-base container">
        <span>© {YEAR} Swift Parcel Courier Services</span>
        <span>ITUE301 AWDF Practical · CSPIT · CHARUSAT</span>
      </div>
    </footer>
  );
}
