// What goes wrong, what to do, and one question for each cause. General guidance, consistent with OSHA and NIOSH advice.
export const CAUSES = {
  lifting: { name: "Lifting, pushing and strain", short: "Strains", wrong: "Back bent, legs straight, load at arm’s length.", right: "Load close, knees bent, back upright. Turn with your feet.",
    steps: ["Test the weight first. Over about 23 kg (50 lb), get help or a cart.", "Keep the load between knee and shoulder height, close to your body.", "Move your feet to turn. Do not twist."],
    ask: "A box weighs 30 kg and sits on the floor. What do you do first?", options: ["Get a second person or a cart", "Lift it quickly to get it over with", "Put on a back belt and lift alone"], why: "Under ideal conditions, NIOSH puts the recommended limit at 23 kg (51 lb). From the floor it is lower. Back belts do not raise it." },
  contact: { name: "Hit, cut or caught", short: "Hit or cut", wrong: "Reaching in while the machine can still move.", right: "Switched off, locked, tried. Then reach in.",
    steps: ["Shut it down and put your own lock on the switch.", "Press start to prove it is dead.", "Only the person who fitted a lock takes it off."],
    ask: "A conveyor jams. The stop button is pressed. Is it safe to reach in?", options: ["No. Lock the power off and test it first", "Yes, if someone watches the button", "Yes, if you are quick"], why: "A stop button can be released by anyone, or by a fault. A lock on the power cannot." },
  slip: { name: "Slips, trips and falls", short: "Slips and trips", wrong: "A spill left for someone else to find.", right: "Stay with it, mark it, clean it.",
    steps: ["Stay at the spill and warn people until it is marked.", "Clean it now, whoever made it.", "Keep walkways clear of boxes, cords and pallets."],
    ask: "You spot water on the floor and you have no mop. What now?", options: ["Stay, warn people and call for a mop and sign", "Go and look for a mop", "Tell your supervisor at the end of the shift"], why: "Most of the risk is in the minutes before anyone marks the spill. Do not leave it alone." },
  height: { name: "Falls from height", short: "Falls from height", wrong: "Ladder too steep, belt buckle outside the rails.", right: "One out for every four up. Stay between the rails.",
    steps: ["Set the base one unit out for every four units up.", "Keep three points on the ladder.", "Move the ladder. Do not lean."],
    ask: "A ladder reaches 4 m up a wall. How far out should its base be?", options: ["1 m", "2 m", "As close to the wall as it will go"], why: "The rule is one out for every four up. Steeper tips back; flatter slides out." },
  vehicle: { name: "Vehicles and forklifts", short: "Vehicles", wrong: "Standing where the driver cannot see you.", right: "Stay on the walkway. Wait for eye contact.",
    steps: ["Never walk behind a vehicle that might reverse.", "Get a wave from the driver before you cross.", "Drivers: if you lose sight of someone, stop."],
    ask: "A forklift is parked with the driver on board. You need to pass behind it. What do you do?", options: ["Wait until the driver sees you and signals", "Walk quickly past", "Listen for the reversing alarm"], why: "In a noisy place, alarms fade into the background. Eye contact does not." },
  exposure: { name: "Heat, chemicals and electricity", short: "Heat and chemicals", wrong: "Working through the heat without a break.", right: "Water, rest and shade before you feel ill.",
    steps: ["Drink about a cup of water every 15 to 20 minutes in the heat.", "New to the heat? Build up over a week or two.", "Read the label before you open any chemical."],
    ask: "A coworker in the sun is confused and has stopped making sense. What do you do?", options: ["Call emergency services and start cooling them", "Send them to sit in the shade", "Give them water and check in ten minutes"], why: "Confusion is a sign of heat stroke, which can kill. Call, then cool with water and ice while you wait." },
  people: { name: "Violence and animals", short: "Violence", wrong: "Backed into a corner.", right: "Keep your distance and a clear way out.",
    steps: ["Stand nearer the door than they are.", "Speak quietly. Give space. Do not touch.", "Leave and call for help early. Report it every time."],
    ask: "Someone starts shouting at you in a small room. Where should you be?", options: ["Near the door, with space between you", "In front of the door, blocking it", "Close to them, with a hand on their arm"], why: "You need a way out, and so do they. Blocking the exit makes things worse." },
  needles: { name: "Needles and sharps", short: "Needles", wrong: "Putting the cap back on by hand.", right: "Straight into the sharps box, uncapped.",
    steps: ["Put the sharps box within reach before you start.", "Switch on the safety guard straight away. Never recap by hand.", "Stuck? Wash with soap and water and report it now."],
    ask: "You have just given an injection. What happens to the needle?", options: ["Guard on, then straight into the sharps box", "Recap it, then find a sharps box", "Leave it on the tray for later"], why: "Recapping puts your other hand in front of the point. Report any needlestick at once, because treatment works best early." },
};
/** The course for one industry: its most common causes, with its own numbers. */
export function plan(name, stats, count = 4) {
  const sorted = Object.entries(stats.causes).filter(([k]) => k !== "unsorted").sort((a, b) => b[1][0] - a[1][0]).slice(0, count), total = stats.cases;
  return { industry: name, cases: total, days: stats.days, slides: sorted.map(([key, [cases, away]]) => ({ key, cases, away, share: cases / total, ...CAUSES[key] })) };
}
