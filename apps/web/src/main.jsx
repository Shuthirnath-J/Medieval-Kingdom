import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
const navigation = [
  ['council', '♜ Royal Council'], ['overview', '♛ Kingdom Overview'],
  ['territories', '⌂ Territories'], ['nobles', '♟ Nobles'],
  ['treasury', '◈ Treasury'], ['military', '⚔ Military'],
  ['chronicle', '✒ Royal Chronicle']
];

function StatCard({ label, value, detail }) {
  return <article><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function Panel({ title, subtitle, children }) {
  return <section className="panel"><div className="panel-title"><h3>{title}</h3><span>{subtitle}</span></div>{children}</section>;
}

function CouncilChat({ campaignId }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/v1/campaigns/${campaignId}/council/messages`)
      .then((response) => response.json())
      .then(setMessages)
      .catch(() => setError('The council records could not be loaded.'));
  }, [campaignId]);

  async function sendMessage(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError('');
    setDraft('');
    try {
      const response = await fetch(`${API}/api/v1/campaigns/${campaignId}/council/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Council request failed');
      setMessages(body.history);
    } catch (requestError) {
      setError(requestError.message);
      setDraft(message);
    } finally {
      setSending(false);
    }
  }

  return <><section className="welcome"><span className="eyebrow">THE ROYAL COUNCIL</span><h2>Speak, and the realm shall answer.</h2><p>Ask for reports, summon nobles, or seek counsel about the kingdom.</p></section><section className="panel council-panel"><div className="panel-title"><h3>Council chamber</h3><span>{messages.length / 2} exchanges</span></div><div className="messages">{messages.length === 0 && <div className="empty-state">The council awaits your first command. Try: “Give me a complete report of my kingdom.”</div>}{messages.map((message) => <div className={`message ${message.role}`} key={message.id}><span className="message-label">{message.role === 'user' ? 'YOU' : 'ROYAL SECRETARY'}</span><p>{message.content}</p></div>)}</div><form className="council-form" onSubmit={sendMessage}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Issue a command to the royal council…" disabled={sending} /><button type="submit" disabled={sending || !draft.trim()}>{sending ? 'Consulting…' : 'Send'}</button></form>{error && <div className="form-error">{error}</div>}</section></>;
}

function App() {
  const [state, setState] = useState(null);
  const [activeSection, setActiveSection] = useState('council');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/v1/campaigns`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seed: 42 }) })
      .then((response) => { if (!response.ok) throw new Error('Campaign creation failed'); return response.json(); })
      .then(setState)
      .catch(() => setError('The Royal API is unavailable. Start it with npm run dev:api.'));
  }, []);

  if (error) return <main className="center"><h1>Medieval Kingdom</h1><p>{error}</p></main>;
  if (!state) return <main className="center">Summoning the royal court…</main>;

  const totals = {
    population: state.territories.reduce((total, territory) => total + territory.population, 0),
    foodProduction: state.territories.reduce((total, territory) => total + territory.foodProduction, 0),
    foodConsumption: state.territories.reduce((total, territory) => total + territory.foodConsumption, 0),
    foodReserves: state.territories.reduce((total, territory) => total + territory.foodReserves, 0),
    militaryStrength: state.nobles.reduce((total, noble) => total + noble.militaryStrength, 0),
    taxIncome: state.territories.reduce((total, territory) => total + territory.taxableValue * territory.taxRate, 0)
  };

  const territoryRows = <Panel title="Royal Territories" subtitle={`${state.territories.length} holdings`}>{state.territories.map((territory) => <div className="row" key={territory.name}><div><b>{territory.name}</b><small>{territory.population.toLocaleString()} residents · {(territory.taxRate * 100).toFixed(0)}% tax</small></div><div><b>{territory.foodReserves.toLocaleString()}</b><small>food reserves</small></div></div>)}</Panel>;
  const nobleRows = <Panel title="Noble Houses" subtitle="Political standing">{state.nobles.map((noble) => <div className="row" key={noble.name}><div><b>{noble.name}</b><small>{noble.territoryName} · {noble.militaryStrength} soldiers</small></div><span className={`badge ${noble.stance}`}>{noble.stance} · {noble.loyalty}% loyalty</span></div>)}</Panel>;

  const renderContent = () => {
    if (activeSection === 'council') return <CouncilChat campaignId={state.id} />;
    if (activeSection === 'territories') return <><section className="welcome"><span className="eyebrow">THE REALMS</span><h2>Territories of the Crown</h2><p>Review the resources and obligations of each holding.</p></section>{territoryRows}</>;
    if (activeSection === 'nobles') return <><section className="welcome"><span className="eyebrow">THE PEERAGE</span><h2>Noble Houses</h2><p>Know the loyalties and military strength of your principal vassals.</p></section>{nobleRows}</>;
    if (activeSection === 'treasury') return <><section className="welcome"><span className="eyebrow">THE ROYAL EXCHEQUER</span><h2>Treasury</h2><p>Review the crown’s current financial position.</p></section><div className="cards"><StatCard label="GOLD RESERVE" value={`${state.treasury.toLocaleString()} gold`} detail="Current royal balance" /><StatCard label="ESTIMATED TAX INCOME" value={`${Math.round(totals.taxIncome).toLocaleString()} gold`} detail="Based on current rates" /></div><Panel title="Treasury status" subtitle="Year 1"><div className="empty-state">No treasury transactions have been recorded yet.</div></Panel></>;
    if (activeSection === 'military') return <><section className="welcome"><span className="eyebrow">THE HOSTS OF THE REALM</span><h2>Military</h2><p>Review the forces held by the noble houses.</p></section><div className="cards"><StatCard label="TOTAL SOLDIERS" value={totals.militaryStrength.toLocaleString()} detail="Under noble command" /><StatCard label="COMMANDERS" value={state.nobles.length} detail="Noble houses with forces" /></div><Panel title="Forces by house" subtitle="Standing strength">{state.nobles.map((noble) => <div className="row" key={noble.name}><div><b>{noble.name}</b><small>{noble.territoryName}</small></div><b>{noble.militaryStrength.toLocaleString()} soldiers</b></div>)}</Panel></>;
    if (activeSection === 'chronicle') return <><section className="welcome"><span className="eyebrow">THE ROYAL ARCHIVES</span><h2>Royal Chronicle</h2><p>The history of your reign will be recorded here.</p></section><Panel title={`Chronicle of ${state.name}`} subtitle="Year 1 · Spring"><div className="empty-state">The first page awaits a deed worthy of remembrance.</div></Panel></>;
    if (activeSection === 'overview') return <><section className="welcome"><span className="eyebrow">KINGDOM OVERVIEW</span><h2>{state.name}</h2><p>A summary of the kingdom’s people, harvests, treasury, and military strength.</p></section><div className="cards"><StatCard label="POPULATION" value={totals.population.toLocaleString()} detail="Across three territories" /><StatCard label="FOOD PRODUCTION" value={totals.foodProduction.toLocaleString()} detail="Seasonal output" /><StatCard label="MILITARY STRENGTH" value={totals.militaryStrength.toLocaleString()} detail="Under noble command" /></div><Panel title="Kingdom risks" subtitle="Initial assessment"><div className="empty-state">Lord Veyron’s opposition is the crown’s most immediate political risk.</div></Panel></>;
    return <><section className="welcome"><span className="eyebrow">COUNCIL BRIEFING</span><h2>Welcome to the throne, Your Highness.</h2><p>The kingdom awaits your wisdom. Choose a section from the royal administration.</p></section><div className="cards"><StatCard label="POPULATION" value={totals.population.toLocaleString()} detail="Across three territories" /><StatCard label="FOOD PRODUCTION" value={totals.foodProduction.toLocaleString()} detail={`${totals.foodConsumption.toLocaleString()} consumed this season`} /><StatCard label="MILITARY STRENGTH" value={totals.militaryStrength.toLocaleString()} detail="Under noble command" /></div><Panel title="Quick report" subtitle="Your realm at a glance"><div className="row"><div><b>Food reserves</b><small>Held across the kingdom</small></div><b>{totals.foodReserves.toLocaleString()}</b></div><div className="row"><div><b>Royal treasury</b><small>Available to the crown</small></div><b>{state.treasury.toLocaleString()} gold</b></div></Panel></>;
  };

  return <div className="app"><header><div><span className="eyebrow">THE ROYAL ADMINISTRATION</span><h1>{state.name}</h1><p>{state.rulerName}, Year {state.year} · {state.season}</p></div><div className="treasury">✦ {state.treasury.toLocaleString()} gold</div></header><div className="layout"><aside><nav>{navigation.map(([id, label]) => <button type="button" className={activeSection === id ? 'active' : ''} onClick={() => setActiveSection(id)} key={id}>{label}</button>)}</nav><div className="seal">BY THE CROWN<br /><small>Established Year I</small></div></aside><main className="content">{renderContent()}</main></div></div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
