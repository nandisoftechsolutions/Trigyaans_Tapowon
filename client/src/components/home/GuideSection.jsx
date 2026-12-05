import React from 'react';
import { Link } from 'react-router-dom';
import SectionHeading from '../SectionHeading.jsx';
import Reveal from './Reveal.jsx';
import { images } from '../../data/siteContent.js';
import './GuideSection.css';

export default function GuideSection() {
  return (
    <section className="guide-section section-pad" id="guide">
      <div className="container">
        <div className="row align-items-center gy-5">
          <div className="col-lg-5">
            <Reveal>
              <div className="portrait-wrap">
                <img
                  src={images.portrait}
                  alt="Portrait of TharaSachin MMJ"
                />
                <div className="portrait-tag">YOUR GUIDE</div>
              </div>
            </Reveal>
          </div>

          <div className="col-lg-7 ps-lg-5">
            <Reveal delay={100}>
              <SectionHeading
                centered={false}
                eyebrow="MEET YOUR GUIDE"
                title="TharaSachin MMJ."
                text="Master Healer · Trigyojas Architect · 18+ years of practice (credentials and experience to be verified before publication)."
              />
            </Reveal>
            <Reveal delay={150}>
              <p className="body-large">
                The discovery call is a space to share your context, understand
                the method and ask direct questions before making a decision.
              </p>
              <p>
                TharaSachin's stated background includes Reiki, Theta Healing,
                Pranic Healing, Past Life Regression and Magnified Healing,
                alongside an MBA from Bangalore University. Please confirm
                qualifications and preferred professional description before
                launch.
              </p>
            </Reveal>
            <Reveal delay={200}>
              <blockquote className="guide-quote">
                "The first step is to understand where you are, what you need,
                and whether this approach is a fit."
              </blockquote>
              <Link to="/book" className="text-link">
                Get to know the method
                <i className="bi bi-arrow-up-right ms-1" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}