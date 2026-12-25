import React, { useEffect, useRef, useState } from "react";
import { assetsUrl } from "../content/assets";
import "./AssetLab.css";

const at = (path) => new URL(path, assetsUrl).href;

/** One live 3D asset over its poster. The poster stays if 3D is unavailable. */
function Stage({ asset, active }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // built by hand: React would set `car` and `scene` as properties, which the elements use internally
    const element = document.createElement(asset.tag);
    Object.entries(asset.attrs).forEach(([key, value]) => element.setAttribute(key, value));
    element.setAttribute("interactive", "");
    element.addEventListener("ready", () => setReady(true));
    import(/* @vite-ignore */ at(asset.script)).catch(() => {});
    host.current.append(element);
    return () => element.remove();
  }, [asset]);

  useEffect(() => {
    Object.keys(asset.toggles).forEach((key) => host.current.firstChild?.toggleAttribute(key, active.includes(key)));
  }, [asset, active]);

  return (
    <>
      <img className={ready ? "is-hidden" : ""} src={at(asset.poster)} alt="" />
      <div className="asset-lab__host" ref={host} />
    </>
  );
}

function AssetLab({ action }) {
  const section = useRef(null);
  const [assets, setAssets] = useState([]);
  const [index, setIndex] = useState(0);
  const [active, setActive] = useState(["on"]);
  const asset = assets[index];

  // several MB of 3D: fetch only when the visitor gets close
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      fetch(at("catalog.json"))
        .then((response) => (response.ok ? response.json() : []))
        .then(setAssets)
        .catch(() => {});
    }, { rootMargin: "400px" });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  // taps on the car itself switch things too, so keep the buttons in step
  const syncFromTap = (event) => setActive(Object.keys(event.detail).filter((key) => event.detail[key]));
  const stage = useRef(null);
  useEffect(() => {
    const node = stage.current;
    node.addEventListener("change", syncFromTap, true);
    return () => node.removeEventListener("change", syncFromTap, true);
  }, []);

  const pick = (next) => { setIndex(next); setActive(assets[next].start ?? ["on"]); };
  const toggle = (key) => setActive((now) => (now.includes(key) ? now.filter((item) => item !== key) : [...now, key]));

  return (
    <section className="works asset-lab" id="assets" ref={section}>
      <div className="section-wrap">
        <div className="section-title-row" data-reveal="split">
          <h2>3D Assets</h2>
          {action}
        </div>
        <p className="asset-lab__intro">A growing series of realistic 3D pieces that run live in the browser and drop into any website as one HTML tag. Drag to look around.</p>

        <div className="asset-lab__stage" ref={stage}>
          {asset && <Stage key={asset.id} asset={asset} active={active} />}
          {asset && Object.keys(asset.toggles).length > 0 && (
            <div className="asset-lab__toggles" role="group" aria-label={`${asset.name} controls`}>
              {Object.entries(asset.toggles).map(([key, label]) => (
                <button type="button" key={key} aria-pressed={active.includes(key)} onClick={() => toggle(key)}>{label}</button>
              ))}
            </div>
          )}
        </div>

        {asset && (
          <>
            <div className="asset-lab__caption">
              <div>
                <h3>{asset.name}</h3>
                <p>{asset.text}</p>
              </div>
              <p><a href={asset.credit.url} target="_blank" rel="noreferrer">{asset.credit.text}</a>{asset.kind === "Car" && ". Not affiliated with the maker"}</p>
            </div>
            <div className="asset-lab__picker" role="group" aria-label="Choose a 3D asset">
              {assets.map((item, i) => (
                <button type="button" key={item.id} aria-pressed={i === index} onClick={() => pick(i)}>
                  <img src={at(item.poster)} alt="" loading="lazy" />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default AssetLab;
