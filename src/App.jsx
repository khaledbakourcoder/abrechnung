import { useState } from 'react'
import './App.css'
import { planWithdrawal, toCents } from './entnahme.js'
import { CiCalculator2 } from "react-icons/ci";
import { GiFuelTank } from "react-icons/gi";

const euroFormat = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const formatEuro = (amount) => euroFormat.format(amount);
const formatNumber = (n) => n.toLocaleString('de-DE');

const emptyInputs = {
  kleingeld: '',
  euro5: '',
  euro10: '',
  euro20: '',
  euro50: '',
  euro100: '',
};

function App() {
  const [inputs, setInputs] = useState(emptyInputs);
  const [outputs,setOutputs]= useState({
    kleingeld: '',
    euro5: '',
    euro10: '',
    euro20: '',
    euro50: '',
    euro100: ''
  });

  const [result, setResult] = useState(null);
  const [resetCount, setResetCount] = useState(0);

  const values = {
    kleingeld: 1,
    euro5: 5,
    euro10: 10,
    euro20: 20,
    euro50: 50,
    euro100: 100,
  };

  const images = {
    kleingeld: '/kleingeld.svg',
    euro5: '/5euro.svg',
    euro10: '/10euro.svg',
    euro20: '/20euro.svg',
    euro50: '/50euro.svg',
    euro100: '/100euro.svg',
  };

  const handleInputChange = (field, val) => {
    setInputs({ ...inputs, [field]: val });
    setResult(null); // altes Ergebnis passt nicht mehr zu den Eingaben
  };

  const handleReset = () => {
    setInputs(emptyInputs);
    setResult(null);
    setResetCount(resetCount + 1); // Felder neu aufbauen, damit auch ungültiger Text verschwindet
  };

  const handleCalculate = (e) => {
    e.preventDefault();

    if (Object.values(inputs).every((val) => val === '')) {
      setResult({ isEmpty: true });
      return;
    }

    const counts = {
      kleingeld: parseFloat(inputs.kleingeld) || 0,
      euro5: parseInt(inputs.euro5, 10) || 0,
      euro10: parseInt(inputs.euro10, 10) || 0,
      euro20: parseInt(inputs.euro20, 10) || 0,
      euro50: parseInt(inputs.euro50, 10) || 0,
      euro100: parseInt(inputs.euro100, 10) || 0,
    };

    const totalInCassa = toCents(
        counts.kleingeld +
        (counts.euro5 * values.euro5) +
        (counts.euro10 * values.euro10) +
        (counts.euro20 * values.euro20) +
        (counts.euro50 * values.euro50) +
        (counts.euro100 * values.euro100)
    );

    const targetStock = 500;
    const amountToRemove = toCents(totalInCassa - targetStock);

    let remainingToRemove = 0;
    let fiftiesLeft = counts.euro50;
    const breakdown = [];

    if (amountToRemove > 0) {
      const denominations = [
        { key: 'euro100', val: 100, name: '100 €', img: images.euro100, isCoin: false },
        { key: 'euro50', val: 50, name: '50 €', img: images.euro50, isCoin: false },
        { key: 'euro20', val: 20, name: '20 €', img: images.euro20, isCoin: false },
        { key: 'euro10', val: 10, name: '10 €', img: images.euro10, isCoin: false },
        { key: 'euro5', val: 5, name: '5 €', img: images.euro5, isCoin: false },
      ];

      const { chosen, coins, remaining } = planWithdrawal(
          amountToRemove,
          denominations.map(({ key, val }) => ({ key, val, available: counts[key] })),
          counts.kleingeld
      );

      denominations.forEach(denom => {
        const billsToTake = chosen[denom.key];
        if (billsToTake > 0) {
          breakdown.push({ name: denom.name, count: `${billsToTake}x`, img: denom.img, isCoin: false });
        }
      });

      if (coins > 0) {
        breakdown.push({ name: 'Kleingeld', count: formatEuro(coins), img: images.kleingeld, isCoin: true });
      }

      remainingToRemove = remaining;
      fiftiesLeft = counts.euro50 - chosen.euro50;
    }

    setResult({
      totalInCassa,
      amountToRemove,
      breakdown,
      remainingToRemove,
      hadFifties: counts.euro50 > 0,
      fiftiesLeft
    });
  };

  const billRows = ['euro5', 'euro10', 'euro20', 'euro50', 'euro100'];

  return (
      <div className="app-container">
        <div className="billing-card">

          {/* HEADER */}
          <div className="header-section">
            <h2 className="header-title"><GiFuelTank className={"tank--icon"}/> Kassen-Abrechnung</h2>
            <div className="target-badge">
              Soll-Bestand: <strong className="target-amount">500,00 €</strong>
            </div>
          </div>

          {/* INPUT FORM */}
          <form onSubmit={handleCalculate} className="billing-form">

            <div key={`kleingeld-${resetCount}`} className="input-row row-kleingeld">
              <img src={images.kleingeld} alt="Kleingeld" className="coin-img" />
              <input type="number" step="0.01" min="0" max="99999" value={inputs.kleingeld} placeholder="0,00" onChange={(e) => handleInputChange('kleingeld', e.target.value)} className="currency-input" />
            </div>

            {billRows.map((key) => {
              const val = values[key];
              const count = Number(inputs[key]);
              return (
                  <div key={`${key}-${resetCount}`} className={`input-row row-${val}euro`}>
                    <img src={images[key]} alt={`${val} Euro`} className="bill-img" />
                    <div className="input-group">
                      <input type="number" min="0" max="9999" value={inputs[key]} placeholder="0" onChange={(e) => handleInputChange(key, e.target.value)} className="currency-input" />
                      <span className="subtotal">
                        {Number.isInteger(count) && count > 0 && `${formatNumber(count)} × ${val} € = ${formatNumber(count * val)} €`}
                      </span>
                    </div>
                  </div>
              );
            })}

            <button type="submit" className="submit-btn">
              Abrechnung erstellen <CiCalculator2 className={"calc--icon"}/>
            </button>
            <button type="button" onClick={handleReset} className="reset-btn">
              Zurücksetzen
            </button>
          </form>

          {/* RESULTS SECTION */}
          {result?.isEmpty && (
              <div className="results-box">
                <div className="status-minus">Bitte zuerst den Kasseninhalt eingeben.</div>
              </div>
          )}

          {result && !result.isEmpty && (
              <div className="results-box">
                {result.amountToRemove > 0 ? (
                    <>
                      <div className="withdraw-total-box">
                        <span className="withdraw-title">Rausnehmen</span>
                        <span className="withdraw-amount">{formatEuro(result.amountToRemove)}</span>
                      </div>

                      {result.breakdown.length > 0 && (
                        <>
                          <h4 className="instruction-title">So nimmst du es raus:</h4>
                          <ul className="instruction-list">
                            {result.breakdown.map((item, index) => (
                                <li key={index} className="instruction-item">
                                  <div className="left-group">
                                    <img
                                        src={item.img}
                                        alt={item.name}
                                        className={item.isCoin ? "result-coin-img" : "result-bill-img"}
                                    />
                                  </div>
                                  <span className="item-count">Nimm {item.count} raus</span>
                                </li>
                            ))}
                          </ul>
                        </>
                      )}

                      {result.remainingToRemove > 0 && (
                          <div className="status-minus status-rest">
                            {formatEuro(result.remainingToRemove)} lassen sich mit den vorhandenen Scheinen und Münzen nicht passend entnehmen. Bitte Geld wechseln.
                          </div>
                      )}

                      {result.hadFifties && (
                          <p className="fifty-note">
                            {result.fiftiesLeft > 0
                                ? '✓ Mindestens ein 50-€-Schein bleibt in der Kasse.'
                                : 'Alle 50-€-Scheine müssen raus, anders geht es nicht auf.'}
                          </p>
                      )}
                    </>
                ) : result.amountToRemove === 0 ? (
                    <div className="status-perfect">
                      Punktlandung! Genau 500,00 € in der Kasse.
                    </div>
                ) : (
                    <div className="status-minus">
                      Kassenminus! Es fehlen {formatEuro(500 - result.totalInCassa)} zu den 500,00 € Grundbestand.
                    </div>
                )}

                {/* Rechenweg: bewusst klein, damit er nicht mit der Entnahme verwechselt wird */}
                <div className="calc-box">
                  <div className="calc-row">
                    <span>Vorher gezählt</span>
                    <span>{formatEuro(result.totalInCassa)}</span>
                  </div>
                  {result.amountToRemove > 0 && (
                      <>
                        <div className="calc-row">
                          <span>− Entnommen</span>
                          <span>{formatEuro(toCents(result.amountToRemove - result.remainingToRemove))}</span>
                        </div>
                        <div className="calc-row calc-row-stays">
                          <span>= Bleibt in der Kasse</span>
                          <span>{formatEuro(toCents(result.totalInCassa - result.amountToRemove + result.remainingToRemove))}</span>
                        </div>
                      </>
                  )}
                </div>
              </div>
          )}

        </div>
      </div>
  )
}

export default App