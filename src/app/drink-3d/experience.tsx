"use client";
import { useRef, type CSSProperties } from "react";
import { LogoLoader } from "../../components/logo-loader";
import { useStory, type Chapter } from "../../components/showcase-3d/use-story";
import { drinks, nutritionRows, servingMl, type AnchorId } from "./drinks";

const storyScreens = 8.7;
const chapters: Chapter[] = [["shell", -1, .42], ["open", 1, 1.98], ["can", 3.3, 4.12], ["lid", 4.5, 5.15], ["label", 5.6, 6.6], ["range", 7.25, 99]];

const noteSides: [AnchorId, string][] = [["skin", "left"], ["flesh", "right"], ["core", "down"]];

export function DrinkExperience() {
  const notes = useRef<Partial<Record<AnchorId, HTMLParagraphElement | null>>>({});
  const { story, stage, canvas, status, statusText, chosen, setChosen, onKeyDown, faceFront } = useStory(async options => {
    const { createDrinkScene } = await import("./scene");
    return createDrinkScene({ ...options, onAnchor: (id, x, y) => { const note = notes.current[id]; if (note) note.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; } });
  }, chapters, storyScreens);
  const drink = drinks[chosen];

  return <><section ref={story} className="d3-story" style={{ "--d3-page": drink.page, "--d3-ink": drink.ink, "--d3-screens": storyScreens, "--d3-fit": drink.fit } as CSSProperties}>
    <div ref={stage} className="d3-stage" data-chapter="shell" data-status={status}>
      <div className="d3-behind">
        <h1 className="d3-copy d3-title" data-for="shell">Fruit first.<br/>Then fizz.</h1>
        <p className="d3-copy d3-giant" data-for="can">{drink.name}</p>
        <p className="d3-copy d3-giant" data-for="range">{drink.name}</p>
      </div>
      <canvas ref={canvas} className="d3-canvas" tabIndex={0} role="img" aria-label="Interactive 3D drink. Drag, or use the left and right arrow keys, to turn it. Press Home to face front." onKeyDown={onKeyDown} onDoubleClick={faceFront}/>
      <div className="d3-front">
        <div className="d3-copy d3-intro" data-for="shell"><p>Pick a fruit, then scroll to slice it open and see it canned. Drag to twist it at any point.</p></div>
        <div className="d3-copy d3-notes" data-for="open">
          {noteSides.map(([id, side]) => <p key={id} ref={node => { notes.current[id] = node; }} className={`d3-note d3-note-${side}`}><span><b>{drink.parts[id][0]}</b>{drink.parts[id][1]}</span></p>)}
        </div>
        <div className="d3-copy d3-side" data-for="can"><h2>{drink.kind}</h2><p>Chilled in a 330&nbsp;ml sleek can.</p></div>
        <div className="d3-copy d3-side d3-side-lid" data-for="lid"><h2>Look it over.</h2><p>Rolled seam, scored mouth, stay-on tab. Give it a flick and it keeps spinning.</p></div>
        <div className="d3-copy d3-side d3-side-lid" data-for="label"><h2>Read the label.</h2><p>Energy, protein, sugars, sodium and carbon dioxide, per 100&nbsp;ml and per can. Drag to reach the ingredients.</p></div>
        <div className="d3-copy d3-side" data-for="range" aria-live="polite"><h2>{drink.kind}</h2><p>{drink.note}</p></div>
        <div className="d3-copy d3-choose" data-for="shell range">
          <div className="d3-picker" role="group" aria-label="Choose a drink">{drinks.map((item, index) => <button key={item.id} type="button" aria-pressed={index === chosen} onClick={() => setChosen(index)} style={{ "--d3-can": item.ground } as CSSProperties}><i aria-hidden="true"/>{item.name}</button>)}</div>
        </div>
        {status === "loading" ? <LogoLoader className="d3-loader" label={statusText}/> : statusText && <p className="d3-status" role="status">{statusText}</p>}
      </div>
    </div>
  </section>
  <section className="d3-facts" style={{ "--d3-page": drink.page, "--d3-ink": drink.ink } as CSSProperties} aria-labelledby="d3-facts-title">
    <div className="d3-facts-text">
      <h2 id="d3-facts-title">What is in the {drink.name.toLowerCase()} can</h2>
      <h3>Ingredients</h3><p>{drink.ingredients}</p>
      <h3>Storage</h3><p>Keep in a cool, dry place away from sunlight. Once opened, drink straight away. Best at 4 to 6&nbsp;°C.</p>
      <p className="d3-sample">This is a design concept. Every value and ingredient here is a sample, to be replaced with tested figures before anything is printed.</p>
    </div>
    <table>
      <caption>Nutrition information <span>Serving size {servingMl} ml, one serving per can</span></caption>
      <thead><tr><th scope="col">Typical values</th><th scope="col">Per 100 ml</th><th scope="col">Per can</th><th scope="col">% RDA per can</th></tr></thead>
      <tbody>{nutritionRows(drink).map(row => <tr key={row.name}><th scope="row">{row.name} <small>{row.unit}</small></th><td>{row.per100}</td><td>{row.perCan}</td><td>{row.rda || "–"}</td></tr>)}</tbody>
    </table>
  </section></>;
}
