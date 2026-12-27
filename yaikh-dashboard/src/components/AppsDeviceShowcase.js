import React, { useRef } from 'react';
import './AppsDeviceShowcase.css';
import YaiMobileWorkspace from './YaiMobileWorkspace';
import { ComputerTower, AiotTower, useAiotLive, useOnScreen } from './DeviceDashboards';

export default function AppsDeviceShowcase({ onModuleClick }) {
  const root = useRef(null);
  const on = useOnScreen(root);
  const live = useAiotLive(on);
  return <section ref={root} className="apps-devices" aria-label="Apps cluster">
    {/* Three towers, left to right (Gamini 2026-12-27): computer · phone and pad · AiOT */}
    <div className="apps-device-row is-towers">
      <ComputerTower on={on} live={live} />
      <div className="hand-devices">
        <article className="device-example device-example-phone">
          <h3 className="device-caption">Mobile phone</h3><p className="device-caption-sub">Personal tasks · worker access</p>
          <div className="phone-frame"><div className="phone-display"><div className="phone-status"><span>9:41</span><div className="phone-island" /><span>▮▮ ▰</span></div><YaiMobileWorkspace onModuleClick={onModuleClick} /><div className="phone-home-indicator" /></div></div>
        </article>
        <article className="device-example device-example-tablet">
          <h3 className="device-caption">Pads</h3><p className="device-caption-sub">Your Yai workspace · made for iPad</p>
          <div className="tablet-frame"><span className="tablet-camera" /><div className="tablet-display"><YaiMobileWorkspace variant="tablet" onModuleClick={onModuleClick} /></div></div>
        </article>
      </div>
      <AiotTower live={live} />
    </div>
  </section>;
}
