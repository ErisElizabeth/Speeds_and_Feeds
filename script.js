/* ================================================================
   Speeds and Feeds Calculator - Logic
   ----------------------------------------------------------------
   Baseline behavior:
     - Read SFM, Chip Load, Number of Flutes, Diameter from inputs.
     - Compute RPM       = (SFM * 3.82) / Diameter
     - Compute Feed Rate = RPM * Number of Flutes * Chip Load
     - Display both results.
     - Re-clicking Calculate after editing inputs updates results.

   Design notes for future-me:
     - All calculation logic is isolated in pure functions
       (computeRPM, computeFeedRate). When the app grows into a
       full "mobile Machinery's Handbook," these can be moved into
       a /calculations module and reused by other tools.
     - The DOM wiring is kept separate from the math so the
       formulas stay easy to verify and unit-test later.
     - Constants like the SFM->RPM factor (3.82) are named so the
       reason for the magic number is documented in one place.
   ================================================================ */


/* ---------------- CONSTANTS ------------------------------------- */

/*
 * SFM_TO_RPM_FACTOR
 * -----------------
 * The classic shop-floor approximation:
 *     RPM = (SFM * 12) / (pi * Diameter)
 * Since 12 / pi ~= 3.8197, machinists commonly round to 3.82.
 * Using the rounded factor matches the formula the user specified
 * and matches what's printed in most reference cards.
 *
 * When we add a "high precision" mode later, swap this for
 * (12 / Math.PI) directly.
 */
const SFM_TO_RPM_FACTOR = 3.82;


/* ---------------- PURE CALCULATION FUNCTIONS -------------------- */

/**
 * Compute spindle RPM from surface feet per minute and tool diameter.
 *
 * @param {number} sfm       - Surface Feet per Minute (cutting speed).
 * @param {number} diameter  - Tool diameter (inches).
 * @returns {number} RPM     - Revolutions per minute.
 */
function computeRPM(sfm, diameter) {
    // Guard against divide-by-zero. The UI layer should also
    // validate, but defending here keeps the math function safe
    // to call from anywhere later on.
    if (diameter === 0) {
        return 0;
    }
    return (sfm * SFM_TO_RPM_FACTOR) / diameter;
}

/**
 * Compute linear feed rate from RPM, flute count, and chip load.
 *
 * @param {number} rpm       - Spindle RPM.
 * @param {number} flutes    - Number of cutting flutes on the tool.
 * @param {number} chipLoad  - Chip load per tooth (inches per tooth).
 * @returns {number} feedRate - Feed rate (inches per minute).
 */
function computeFeedRate(rpm, flutes, chipLoad) {
    return rpm * flutes * chipLoad;
}


/* ---------------- DOM HELPERS ----------------------------------- */

/**
 * Read a numeric value from an input element.
 * Returns NaN if the field is blank or non-numeric so the caller
 * can decide how to handle missing input.
 */
function readNumber(elementId) {
    const el = document.getElementById(elementId);
    // parseFloat tolerates trailing whitespace and partial input
    // better than Number() for user-typed values.
    return parseFloat(el.value);
}

/**
 * Format a numeric result for display.
 * - decimals: how many decimal places to round to.
 * - Falls back to "--" for invalid values so the UI never shows
 *   "NaN" or "Infinity".
 *
 * Later we can extend this to honor unit preferences (in vs mm).
 */
function formatResult(value, decimals) {
    if (!Number.isFinite(value)) {
        return "--";
    }
    return value.toFixed(decimals);
}


/* ---------------- MAIN CALCULATE HANDLER ------------------------ */

/**
 * Pull values from the form, run the math, write the results
 * back to the DOM. Called by the Calculate button.
 */
function handleCalculate() {
    // 1. Gather inputs.
    const sfm      = readNumber("sfm");
    const chipLoad = readNumber("chipLoad");
    const flutes   = readNumber("flutes");
    const diameter = readNumber("diameter");

    // 2. Compute. Pure functions stay pure - they just propagate
    //    NaN if inputs are missing, which formatResult handles.
    const rpm      = computeRPM(sfm, diameter);
    const feedRate = computeFeedRate(rpm, flutes, chipLoad);

    // 3. Write results to the DOM.
    //    - RPM is rounded to a whole number (spindle speeds are
    //      practically set in integer RPM on most controls).
    //    - Feed Rate is shown to one decimal place.
    document.getElementById("rpmOutput").textContent      = formatResult(rpm, 0);
    document.getElementById("feedRateOutput").textContent = formatResult(feedRate, 1);
}


/* ---------------- WIRE UP EVENTS -------------------------------- */

// Wait for the DOM to be ready before attaching listeners. Because
// the <script> tag is at the bottom of the body this is usually
// safe immediately, but DOMContentLoaded is the explicit guarantee.
document.addEventListener("DOMContentLoaded", function () {

    // Calculate button click.
    document
        .getElementById("calculateBtn")
        .addEventListener("click", handleCalculate);

    // Quality-of-life: pressing Enter from any input also calculates.
    // On mobile this means the keyboard's "Go"/"Done" key triggers
    // the calculation without the user needing to dismiss the keypad
    // first to tap the button.
    const inputs = document.querySelectorAll(".calc-card input");
    inputs.forEach(function (input) {
        input.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                handleCalculate();
            }
        });
    });
});
