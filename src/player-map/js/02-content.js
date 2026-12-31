/* =====================================================================
   CONTENT
   Everything the map says lives here. Edit text freely; the engine
   below renders whatever is in these tables.
   ===================================================================== */
const W = 3300, H = 2380;
const FIELD = { x: 1300, y: 850, r: 330 };

const REGIONS = {
  field:   { name: "The Field",        sub: "Five functions around the player", color: "#ffffff",
    blurb: "The circle has no internal borders. Five functions act on the player's current state (the dot). Recreation, Competition, Development and Selection sit around it. Pathway, the fifth, sits on the rim because it arrives from outside. These are what happens, not where you rank. The common path runs Play to Test to Learn to Choose, but nobody has to walk it in order, and most people walk it more than once." },
  backed:  { name: "Pathway",  sub: "The fifth function: an institution bears the risk", color: "#e2b94f",
    blurb: "Everything on this plate exists because a club or a college is risking something on a player. Fees waived, school paid, a contract signed. That is what makes it Pathway, and why it is the one function the player does not control. It is narrower than people think, it ends more often than it continues, and the roads off it go everywhere." },
  cross:   { name: "The Crossroads",   sub: "When the field says no", color: "#c9606c",
    blurb: "Five things stop a player: a no, a body, a bank account, a distance, a loss of wanting. None of them is a verdict. Every one of them is a junction with roads out. This is the most traveled plate on the map and the least talked about." },
  college: { name: "College Country",  sub: "A field inside a field", color: "#8f98d2",
    blurb: "College has all five functions of its own: intramural play, varsity competition, training and school, recruiting and cuts, and the scholarship, which is pathway. The game gets you in the door. The degree is the product that walks out." },
  adult:   { name: "The Adult Game",   sub: "The game stops being organized for you. It doesn't stop.", color: "#63b39d",
    blurb: "Most people who ever played are here, or will be. Pickup, Sunday league, futsal, semi-pro, over-30s, the sideline of your kid's U8 team. Mostly Play and Test, some Learn, almost no Choose. Cheap, local, lifelong." },
  work:    { name: "The Working Game", sub: "Soccer as a job without playing", color: "#d4737c",
    blurb: "Every job here is a five-function field of its own: you volunteer (play), the market scores you (test), you get licensed and mentored (learn), someone hires you (choose), and pathway begins when a club pays you full time. Former players have a head start. Non-players walk in all the time." },
  lens:    { name: "The Lens",         sub: "Every industry has five functions", color: "#a79bd1",
    blurb: "Once you've seen the five functions in soccer, you can find them in medicine, building, finance, law, teaching, anything. Hobbyists, markets, training, hiring, backing. This plate is the map used as an instrument." },
  beyond:  { name: "Beyond the Game",  sub: "What the game leaves in a person", color: "#dba35f",
    blurb: "Twelve attributes. Each one was earned somewhere specific on the map and each one travels into other work. This is the answer to the question 'what was all that for?' when the playing stops." }
};

const PLATES = [
  { id: "work",    x: 520,  y: 470,  w: 760, h: 540 },
  { id: "college", x: 2050, y: 400,  w: 660, h: 480 },
  { id: "backed",  x: 2110, y: 1420, w: 660, h: 400 },
  { id: "cross",   x: 1280, y: 1520, w: 740, h: 230 },
  { id: "adult",   x: 520,  y: 1330, w: 760, h: 480 },
  { id: "lens",    x: 2830, y: 960,  w: 600, h: 700 },
  { id: "beyond",  x: 1560, y: 2110, w: 2600, h: 320 }
];

const POVS = [["player","Player"],["parent","Parent"],["coach","Coach"],["club","Club"]];
const POV_LABEL = { player:"player", parent:"parent", coach:"coach", club:"club" };

const ATTRS = [
  { id:"reading",  t:"Reading the Game",            g:"R",
    carries:"Pattern recognition under time pressure. You see the shape of a problem before it finishes forming.",
    goes:"A clinician reading a room. A site foreman seeing the sequencing error before the pour. An analyst catching the trend early.",
    q:"What did I see coming today that nobody said out loud?" },
  { id:"reps",     t:"Repetition Tolerance",         g:"Rp",
    carries:"You can do the boring thing a thousand times and still care about the thousand-and-first.",
    goes:"Residency. Apprenticeship. Learning a codebase. Practicing a closing argument. Every craft has a wall of reps and most adults quit at it.",
    q:"What am I willing to repeat until it's automatic?" },
  { id:"selection",t:"Selection Literacy",           g:"S",
    carries:"You know a no is a fit decision made by a stranger with needs. You can hear one and keep working.",
    goes:"Job hunts, funding rounds, admissions, auditions, promotions. The people who do well in them are rarely the best. They are the ones who don't collapse at the no.",
    q:"What did that room need, and was it what I am?" },
  { id:"role",     t:"Role Clarity",                 g:"Ro",
    carries:"You've played a position. You know what it means to do your job so others can do theirs.",
    goes:"Surgical teams, build crews, legal teams, startups. Everyone wants to be the striker. The ones who get trusted know what the left back is for.",
    q:"What is my actual job on this team right now?" },
  { id:"voice",    t:"Communicating Under Pressure", g:"V",
    carries:"Short, loud, clear, kind enough to be heard. Learned at a full sprint with the ball coming.",
    goes:"An ER. A job site. A courtroom. A product launch going sideways. Calm, specific talk when things are moving is rare and people notice it.",
    q:"Did I say the one thing that mattered, or the five that didn't?" },
  { id:"time",     t:"Time Discipline",              g:"T",
    carries:"Training, school, travel, sleep. You have run a calendar with real consequences since you were twelve.",
    goes:"Any career that is actually two careers at once: residency plus a family, a trade plus a license, a startup plus a day job.",
    q:"What's the one block on the calendar that can't move?" },
  { id:"system",   t:"Working Inside a System",      g:"W",
    carries:"You've been part of something you didn't design, understood its rules, and made it better from inside.",
    goes:"Hospitals, firms, unions, governments, companies. Most important work happens inside institutions. Knowing how to move inside one is the skill.",
    q:"What is this system actually rewarding, whatever it says it rewards?" },
  { id:"range",    t:"Range",                        g:"Rg",
    carries:"Other places, other languages, other ways of doing the same thing. You can walk into a strange room.",
    goes:"International work, cross-functional teams, any job where the first week is in a room where nobody knows you.",
    q:"What do they do differently here, and what does that tell me?" },
  { id:"body",     t:"Body Literacy",                g:"B",
    carries:"You know what your body is telling you and when to listen to it. Usually learned the hard way.",
    goes:"Medicine from the patient side. Trades that wear a body out. Long careers in anything, which require a body that lasts.",
    q:"What is my body saying that I'm pretending not to hear?" },
  { id:"losing",   t:"Losing Well",                  g:"L",
    carries:"You've lost in public and shown up the next day with the same effort.",
    goes:"Sales, research, founding, litigation, surgery. Every serious career loses in public weekly. The ones who last are the ones who can.",
    q:"What's the next session, and am I bringing full effort to it?" },
  { id:"lead",     t:"Leading Without the Title",    g:"Ld",
    carries:"Captaincy is given. Leadership isn't. You've organized a pickup game, which is management with no authority.",
    goes:"Every workplace where the real leader isn't the person with the title. Which is most of them.",
    q:"Who's not being heard, and how do I change that without being asked?" },
  { id:"fit",      t:"Fit Thinking",                 g:"F",
    carries:"You ask 'is this the right room for what I need right now?' instead of 'am I good enough?'",
    goes:"The single most useful career question there is. Jobs, cities, partners, schools, companies. Fit beats prestige every time.",
    q:"What do I need right now, and does this place actually do that?" }
];

/* kind: fn | center | gate | bridge | break | place | lens | tryit | attr
   r: region id. attr: attribute id earned on visiting. pov: optional per-view line. */
const NODES = [
  /* ---------- THE FIELD ---------- */
  { id:"you", r:"field", k:"center", x:1300, y:850, t:"You", kind:"The player's current state", attr:"fit",
    s:"The dot in the middle is where the player is right now. Not a rank. Not a level. A state.",
    m:"Everything on this map points at this dot. Four functions act on it from around the circle. The fifth, Pathway, reaches it only when an institution puts something at risk. The question you use to read the map is fit: does what this player needs right now match what this place actually does? The dot moves. It is supposed to.",
    pov:{ player:"You are the dot. Nothing on this map is a verdict on you.", parent:"Your job is to read where the dot actually is, not where you want it to be.", coach:"Your session should match the dot in front of you, not the dot on the brochure.", club:"The dot is a person. Your program is a function. Don't confuse the two." } },

  { id:"play", r:"field", k:"fn", x:1070, y:850, t:"PLAY", sub:"Recreation", kind:"Function", c:"var(--play)", tone:329.63, attr:"lead",
    s:"Soccer for its own sake. Pickup, rec league, the backyard. No one is measuring. This is where love of the game is made, and the one function that never closes.",
    m:"Six-year-olds live here. Forty-year-olds live here. Pros come back here on their day off. Recreation is cheap, local, and answers the only question that matters at the start: do you want to play again tomorrow? What happens here: touches, friends, freedom, a scoreboard nobody writes down. The risk: adults turning it into a test too early. Where it goes: into Test when the player wants more, into the Adult Game for life, and back here from everywhere else on the map.",
    pov:{ player:"Play as much as you can. Nobody is grading you here. That is the point.", parent:"If your child is 6 to 9, this function is the whole job. Volume of play beats quality of program.", coach:"Your job here is to make them want to come back. Fun is the outcome. Skill is the side effect.", club:"Rec is your widest door and your cheapest product. Treat it as a feeder and you'll kill it." } },

  { id:"test", r:"field", k:"fn", x:1300, y:620, t:"TEST", sub:"Competition", kind:"Function", c:"var(--test)", tone:277.18, attr:"losing",
    s:"Games that count. Standings, scores, a bracket. Competition tells you how you stack up today. That is all it tells you.",
    m:"Competition answers one question: how do you do against others, under pressure, right now? It does not develop you by itself. It reveals. Travel leagues, tournaments and showcases are all competition. They cost the most and get the most attention because they are visible. What happens here: wins, losses, nerves, playing time decisions, the first time a result makes someone cry in a car. The risk: paying for competition and believing you bought development.",
    pov:{ player:"A bad game is data, not a sentence. Take the data, leave the sentence.", parent:"Before you pay, ask: are we buying the game, the test, or the path? Competition is the test.", coach:"Results reveal what training built or didn't. Don't coach the scoreboard. Read it.", club:"Competition is your highest-margin product. Be honest about what it is and isn't." } },

  { id:"learn", r:"field", k:"fn", x:1530, y:850, t:"LEARN", sub:"Development", kind:"Function", c:"var(--learn)", tone:220.0, attr:"reps",
    s:"Where the player actually gets better. Training, repetition, feedback, time. Slow, unglamorous, and the only function that compounds.",
    m:"Development is deliberate work on the player: technique, decisions, body, mind. It can happen at a club, with a trainer, on a phone screen, in a garage with a wall. It is the function families most want and most often fail to get, because it hides inside programs sold as competition. What happens here: thousands of repetitions, corrections, plateaus, a breakthrough, another plateau. The risk: mistaking being busy (practices, games, travel) for getting better.",
    pov:{ player:"Get better at one thing a month. You pick it. You measure it.", parent:"Ask any program: what will my child be able to do in June that they can't do now? No answer means it isn't development.", coach:"If you can't name what each player is working on, you are running competition in a training vest.", club:"Development is the function you claim. Prove it with before-and-after, not with logos." } },

  { id:"choose", r:"field", k:"fn", x:1300, y:1080, t:"CHOOSE", sub:"Selection", kind:"Function", c:"var(--choose)", tone:164.81, attr:"selection",
    s:"Someone picks. Tryouts, cuts, rosters, ID camps, recruiting. Selection sorts players into rooms. It says nothing about who they will become.",
    m:"Selection is a sorting event run by someone else with their own needs: a roster to fill, a position to cover, a budget to hit. It happens at 8, at 12, at 16, at 18, at 22, and again every year of a working life. It is the function with the most emotion and the least information. What happens here: a yes or a no, often with no explanation. The risk: treating a selection decision as a judgment of worth instead of a fit decision made by a stranger with a spreadsheet.",
    pov:{ player:"A no means you didn't fit that room that day. Ask what they needed. Then decide if you want to fit it.", parent:"Never let a selection event become the family's verdict on the child. Read it as fit, then move.", coach:"If you cut a player, tell them why in one honest sentence. It's the cheapest development you'll ever give.", club:"Selection without feedback is extraction. Give the reason." } },

  /* handoff gates */
  { id:"g1", r:"field", k:"gate", x:1088, y:638, t:"First Scoreboard", kind:"Handoff: Play to Test", attr:"voice",
    s:"The moment play starts to count. Usually age 8 to 10. The first handoff, and the one most families rush.",
    m:"What breaks here: a child who loved playing meets a scoreboard, a coach who wants to win, and parents on a sideline. Some thrive. Many go quiet. The question to ask: does this child want this test, or do we? Stay signals: still begging to play after games. Move signals: asking for more, not less. Step back signals: stomach aches before games, silence in the car.",
    pov:{ player:"If games stop being fun, say so. That's information, not weakness.", parent:"Watch the car ride home. It tells you more than the score.", coach:"At this gate you are either building players or burning them. There's no neutral.", club:"The age you push kids through this gate is a business decision. Own it." } },

  { id:"g2", r:"field", k:"gate", x:1512, y:638, t:"The Training Question", kind:"Handoff: Test to Learn", attr:"reading",
    s:"When competing stops being enough and the player needs to actually improve. The handoff most programs skip.",
    m:"What breaks here: families keep buying more competition (another league, another tournament) when the player needs repetition and feedback. The question: what is my child working on, and who is working on it with them? If nobody can answer, you are standing at this gate and haven't crossed it. Crossing it is often cheap: a wall, a ball, a plan, a person who corrects you.",
    pov:{ player:"Know what you're working on this month. If you don't, you're just playing games. Which is fine, but call it that.", parent:"More games is not more development. Ask where the reps are.", coach:"Your training week should answer this question for every player by name.", club:"If your development product is just more games, you're selling competition twice." } },

  { id:"g3", r:"field", k:"gate", x:1540, y:1012, t:"The Tryout Door", kind:"Handoff: Learn to Choose", attr:"role",
    s:"Taking developed ability into a room where someone picks. Where the stakes get loud.",
    m:"What breaks here: a player who has been developing well gets evaluated in forty minutes by someone who needs a left back. The question: what does this room need, and is that what we are? Prepare for the test as a test. Don't let the outcome rewrite the development that got you here.",
    pov:{ player:"Find out what they need before you walk in. Then show them that.", parent:"The tryout is theirs, not yours. Drive, watch, say little.", coach:"If you're picking: know what you need and say it. If you're sending: prepare the player for the room, not the dream.", club:"Publish what you're looking for. It costs nothing and it is the decent thing." } },

  { id:"g4", r:"field", k:"gate", x:1088, y:1062, t:"The Way Back", kind:"Handoff: Choose to Play", attr:"system",
    s:"After a selection, picked or not, the player goes back to playing. This gate is always open. Most people forget it exists.",
    m:"What happens here: the player returns to the ball without a scoreboard. For a picked player, this keeps love of the game alive under pressure. For an unpicked one, this is where the real decision gets made: do I still want to play? If yes, the map is still open. If no, the map is still open, just with different roads. This gate also leads straight into the Adult Game, at any age.",
    pov:{ player:"Whatever happened at the tryout, go play tomorrow. Then decide.", parent:"Make sure there is somewhere to just play after a hard no. It's the best medicine on the map.", coach:"Send your cut players somewhere to play. Tell them where.", club:"A rec program that welcomes back your cut players is your reputation in ten years." } },

  { id:"bridge", r:"field", k:"bridge", x:1470, y:1144, t:"PATHWAY", sub:"The fifth function", kind:"Function · arrives from outside", tone:440,
    s:"Pathway isn't a stage you climb to. It's a condition. It switches on when an institution risks something on the player: money, a roster spot, a reputation. Then, usually, it switches off.",
    m:"An academy that waives fees. A college that pays for school. A club that signs a contract. Each one is bearing risk, and that is what makes it pathway. It can begin at 12 or at 22 or never. It ends the moment the risk is withdrawn, which is most of the time, for most players. You don't carry pathway. It carries you, for a while. Five functions shape the player. Four sit around the dot. Pathway arrives when an institution risks something on them.",
    pov:{ player:"If nobody is risking anything on you yet, you are not on pathway. That's normal. You're on the field. Keep working.", parent:"If you're paying, it is not pathway. It may be good. It isn't pathway.", coach:"Say the quiet part: your program is development or competition unless the club bears the cost.", club:"You can only call it a pathway if you carry the risk. Otherwise call it what it is." } },

  /* ---------- THE CROSSROADS ---------- */
  { id:"notpicked", r:"cross", k:"break", x:1280, y:1568, t:"Not Picked", kind:"The no", attr:"selection",
    s:"The no. At 12, 16, 18, or 22. The most common event on this map and the one nobody prepares for.",
    m:"What it is: a fit decision by a stranger with needs. What it isn't: a measure of who you are or will be. Almost everyone who does anything in the game was told no at least once, usually more. The roads from here go everywhere: back into the field at Play or Learn, into College Country, into the Adult Game, into the Working Game, straight into Beyond. Pick one. Then pick another later if you want.",
    pov:{ player:"You didn't fit that room on that day. Ask what they needed. Go play tomorrow. Decide next week.", parent:"Your face in the first ten seconds is what they'll remember. Make it calm.", coach:"One honest sentence about why, and one honest sentence about where to go next.", club:"Every player you cut tells thirty people about how you did it." } },

  { id:"injury", r:"cross", k:"break", x:1140, y:1500, t:"Injury", kind:"The body says no", attr:"body",
    s:"The body says no. Sometimes for a season, sometimes for good.",
    m:"What happens: rehab, watching, an identity that shakes. Rehab is development, just aimed at the body, so the player is still in Learn. Injured players make sharp analysts and coaches because they spend a season watching. Roads: back into Learn, into the Working Game through performance and medical, or into Beyond with body literacy most people never get.",
    pov:{ player:"You are still a player while you're hurt. Watch like one.", parent:"Protect the long body over the short season. Every time.", coach:"Keep the injured player in the room. Give them a job.", club:"How you treat the injured player is your real culture." } },

  { id:"money", r:"cross", k:"break", x:1420, y:1500, t:"Money Runs Out", kind:"The bank account says no", attr:"system",
    s:"The family can't pay for the next level. Common. Rarely said out loud.",
    m:"In a pay-to-play system money is a function of its own, sitting under all the others. What happens: the family quietly drops down or out, and tells the child it's about something else. Roads: Recreation never closes and never costs much. Low-cost development (pickup, a wall, video, a plan) is real development. Scholarships inside College Country are the Pathway route. Say it plainly in the family and plan from there.",
    pov:{ player:"Money is a system problem, not a you problem. Keep playing wherever it's free.", parent:"Say the number out loud at home. Hiding it costs more than the number.", coach:"Know which of your players are one invoice from leaving. Make a call before it happens.", club:"If your best player leaves over a fee, your fee structure is the thing you should look at." } },

  { id:"geo", r:"cross", k:"break", x:990, y:1560, t:"Geography", kind:"The map says no", attr:"range",
    s:"The right program is three hours away. Or in another country.",
    m:"Distance decides more careers than talent does. What happens: a family does the math on hours, gas and siblings, and the answer is usually no. Roads: stay local and develop (Learn is portable, Choose is not), or move, which is a family decision and not a soccer one. Either road is legitimate. Only one gets talked about.",
    pov:{ player:"You can get better anywhere. You can only get picked where the pickers are. Know which one you need right now.", parent:"Moving a family for a 13-year-old's soccer is a family decision. Make it as one.", coach:"Build the players in front of you. Don't send them away to be built.", club:"If the only road to your top team runs through a car, you are selecting for parents, not players." } },

  { id:"burnout", r:"cross", k:"break", x:1570, y:1565, t:"Burnout", kind:"The wanting says no", attr:"fit",
    s:"The player stops wanting it. Usually after years of adults wanting it for them.",
    m:"Wanting to stop is information, not failure. What happens: the player goes quiet, gets injured more, finds reasons to miss. Roads: The Way Back gate (play with no scoreboard, no adults watching), a real break with a door left open, the Adult Game later when it's theirs again. Many players who stop at 15 are back at 25 and play until they're 60.",
    pov:{ player:"Stopping isn't quitting. Leave a door open and walk through it when you want to.", parent:"If you want it more than they do, you've found the problem. It isn't them.", coach:"A tired player needs a different week, not a harder one.", club:"Your retention problem starts three seasons before the player leaves." } },

  /* ---------- PATHWAY (territory) ---------- */
  { id:"academy", r:"backed", k:"place", x:1880, y:1350, t:"Academy Place", kind:"Club bears the cost", c:"var(--path)", attr:"time",
    s:"A club covers the cost and gives a spot. Training most days, school arranged around it. The club is betting on you. Bets get called.",
    m:"This is pathway at 12 to 18. What happens: full-time training, travel, a schedule run by the club, and an annual decision about whether the bet continues. Most academy players are released before a pro contract. The good ones leave with development nobody can take back and a clear road into College Country." },
  { id:"scholar", r:"backed", k:"place", x:2040, y:1300, t:"Scholarship", kind:"College bears the cost", c:"var(--path)", attr:"time",
    s:"A college pays for some or all of school because of soccer. Backed, but renewed year to year. This is pathway inside College Country.",
    m:"What happens: a roster spot and money with conditions attached: grades, fitness, the coach staying, the program keeping its budget. Partial scholarships are the norm. The real product is still the degree. The soccer is the way it gets paid for." },
  { id:"pro", r:"backed", k:"place", x:2200, y:1350, t:"Pro Contract", kind:"Club pays you", c:"var(--path)", attr:"voice",
    s:"A club pays you to play. First contracts are usually short and small. The real product is the next contract.",
    m:"What happens: training is the job, performance is reviewed constantly, and the contract has an end date on the front page. Most first contracts are not renewed. The road out of here is the most important one on the map, and the one players prepare for least. Playing careers end for everyone. Usually sooner than planned." },
  { id:"released", r:"backed", k:"place", x:2040, y:1500, t:"Released", kind:"The risk is withdrawn", c:"var(--break)", attr:"losing",
    s:"The club says no. The risk is withdrawn. This happens to most backed players at some point.",
    m:"Not a verdict. A budget decision, a coaching change, a glut at your position, an injury at the wrong time. Roads: another club (trials), College Country if age allows, the Adult Game, the Working Game where your inside knowledge is worth money, or Beyond with a stack of attributes most people never earn." },
  { id:"trials", r:"backed", k:"place", x:2290, y:1520, t:"Trials Abroad", kind:"Another club, another country", c:"var(--path)", attr:"range",
    s:"A two-week audition at a club somewhere else. Lower divisions across Europe, Scandinavia, Asia, Australia take players who are good and mobile.",
    m:"What happens: culture, language, money up front, no guarantee. You will be judged against locals the coach already knows. What you take: range, independence, and a map in your head of how the sport works everywhere. Some of the best careers in the Working Game started as failed trials." },

  /* ---------- COLLEGE COUNTRY ---------- */
  { id:"recruit", r:"college", k:"place", x:1820, y:420, t:"The Recruiting Gate", kind:"College selection", c:"var(--college)", attr:"selection",
    s:"College coaches pick from showcases, video, emails and relationships. A selection function with a long timeline and its own language.",
    m:"Starts at 15 or 16 for the most visible players, later for everyone else. What happens: emails sent, camps paid for, coaches who watch and don't call. The question: what does this program need next year, not what do they say they value? Roads: the scholarship, the walk-on, the club team, or a different school entirely." },
  { id:"divisions", r:"college", k:"place", x:1990, y:300, t:"The Divisions", kind:"Rules, not rankings", c:"var(--college)", attr:"fit",
    s:"D1, D2, D3, NAIA, JUCO. Not a ranking of quality. A set of rules about money, time and seasons.",
    m:"D1 and D2 can offer athletic money. D3 cannot but often offers academic money that adds up to more. NAIA has its own rules. JUCO is two years, cheaper, and a real road into any of the others. Players move between all of them. Fit beats prestige every time, and the player who picks on fit usually plays more." },
  { id:"walkon", r:"college", k:"place", x:1990, y:480, t:"Walk-On", kind:"Unbacked, inside", c:"var(--college)", attr:"losing",
    s:"You make the roster without being recruited. Nobody held a spot for you. You earn one from inside.",
    m:"What happens: you prove it in preseason against players the coach already chose. Some walk-ons end up backed. Most don't and play anyway. What you take: how to enter a room nobody held for you, which is most rooms in a working life." },
  { id:"clubintra", r:"college", k:"place", x:2140, y:560, t:"Club & Intramural", kind:"Play and Test at 20", c:"var(--college)", attr:"lead",
    s:"College soccer without the varsity label. Competition, travel, friends. Not a consolation. The adult game starting early.",
    m:"Most college students who play, play here. Club teams travel, compete in national brackets and are run by the players themselves, which is leadership and operations training nobody calls that. Roads: straight into the Adult Game, and into the Working Game through the organizing you did without noticing." },
  { id:"transfer", r:"college", k:"place", x:2160, y:320, t:"Transfer", kind:"A second selection, better information", c:"var(--college)", attr:"fit",
    s:"Changing schools to change fit. Common now. A second selection event, this time with real information about what you need.",
    m:"What happens: a year of knowing what didn't work, then a new recruiting process run by a player who finally knows what to ask. Transfers up and down are both normal. The question is the same as everywhere: what do I need now, and does this place do that?" },
  { id:"degree", r:"college", k:"place", x:2300, y:420, t:"The Degree", kind:"The actual product", c:"var(--college)", attr:"time",
    s:"The actual product of College Country. The game got you in the door. The degree is what walks out.",
    m:"What you take into Beyond: proof you can finish something hard over four years while being evaluated constantly, and a calendar discipline most graduates never built. Roads from here: a pro draft or trial (rare), the Adult Game (most), the Working Game (many), Beyond (everyone, eventually)." },
  { id:"draft", r:"college", k:"place", x:2320, y:600, t:"Draft & Pro Trials", kind:"Back onto Pathway", c:"var(--path)", attr:"selection",
    s:"A few players leave college into pro contracts. Most don't. Plan for both, in that order of likelihood.",
    m:"What happens: a draft or a trial, a short contract or a no. Even the yes is usually a small contract with a short end date. The degree is why the no is survivable. Roads: Pro Contract, semi-pro while you try again, or the rest of the map." },

  /* ---------- THE ADULT GAME ---------- */
  { id:"pickup", r:"adult", k:"place", x:280, y:1230, t:"Pickup", kind:"Pure Play", c:"var(--adult)", attr:"lead",
    s:"Show up, play, go home. The purest Play on the map. Every city has it and it costs nothing.",
    m:"What happens: strangers become teammates, nobody keeps the score for long, and the best player on the field is often fifty. Someone has to organize it, though, which is leadership with no title and no pay. Pickup is where many adults rediscover why they ever played." },
  { id:"sunday", r:"adult", k:"place", x:470, y:1200, t:"Sunday League", kind:"Adult amateur", c:"var(--adult)", attr:"system",
    s:"Organized, cheap, competitive enough. Teams last decades. This is where the game lives for most adults who still play.",
    m:"What happens: a season, a table, a kit, a group chat. Play and Test, a little Learn, almost no Choose. Roads: futsal, over-30s, coaching your kid, running the league, which is the Working Game by accident." },
  { id:"futsal", r:"adult", k:"place", x:660, y:1240, t:"Futsal & Small-Sided", kind:"Development disguised as fun", c:"var(--adult)", attr:"reading",
    s:"Indoor, fast, more touches per minute than anything else on the map. Development disguised as fun.",
    m:"What happens: the ball comes back every three seconds and the decisions never stop. Players of every age get sharper here without anybody calling it training. It's also one of the cheapest doors on the map for a kid whose family can't afford the travel team." },
  { id:"semipro", r:"adult", k:"place", x:780, y:1400, t:"Semi-Pro", kind:"Serious soccer for people with jobs", c:"var(--adult)", attr:"time",
    s:"Regional leagues where you might get gas money. Serious soccer for people with day jobs. A real road back toward Pathway for a few.",
    m:"What happens: training two nights a week, games on weekends, a job on Monday. Some players get spotted here and signed. Most play because it's the highest level that still fits a life. Both are legitimate." },
  { id:"masters", r:"adult", k:"place", x:560, y:1430, t:"Over-30s & Walking", kind:"The game adapts to the body", c:"var(--adult)", attr:"body",
    s:"The game changes shape to fit the body. Over-30s, over-40s, over-50s, walking football. You can play into your 70s.",
    m:"What happens: different rules, slower speeds, the same feeling. The people here have been on every other plate on this map and came back. That's the strongest argument for Recreation there is." },
  { id:"coachkid", r:"adult", k:"place", x:320, y:1440, t:"Your Kid's Sideline", kind:"The return road", c:"var(--adult)", attr:"lead",
    s:"You come back into Play as the adult on the sideline. Everything on this map now applies to someone you love.",
    m:"What happens: you volunteer for a U8 team, and every handoff you ever went through comes back with the stakes reversed. This is the most common way adults re-enter the field and the most common entry into the Working Game. Roads: back to Play, or the coaching ladder." },

  /* ---------- THE WORKING GAME ---------- */
  { id:"coaching", r:"work", k:"place", x:260, y:330, t:"Coaching Ladder", kind:"Grassroots to pro license", c:"var(--work)", attr:"voice",
    s:"Volunteer to licensed to paid. Selection happens here too: someone hires you.",
    m:"Its own five functions: coach a U8 team this Saturday (play), your team's results get judged (test), licenses, mentors, hours (learn), a club hires you (choose), and pathway begins when a club pays you full time and bets its program on you. Former players start with credibility. Non-players start with patience. Both get hired." },
  { id:"referee", r:"work", k:"place", x:430, y:290, t:"Referee Ladder", kind:"The clearest ladder on the map", c:"var(--work)", attr:"voice",
    s:"Grassroots to pro. The one road with a clear ladder, a shortage of people, and pay at every rung.",
    m:"What happens: a course, a badge, a Saturday of U10 games, and a path that is assessed and promoted on a schedule. The skill is reading the game and communicating under pressure while everyone disagrees with you. Teenagers can start. Adults can start." },
  { id:"analysis", r:"work", k:"place", x:600, y:320, t:"Analysis & Data", kind:"Reading the game as a job", c:"var(--work)", attr:"reading",
    s:"Video, numbers, scouting reports. Reading the game is the skill. The game already taught you that.",
    m:"What happens: hours of footage, patterns nobody else saw, a report a coach actually uses. Entry is cheap: free footage, free tools, a public account. Pathway begins when a club pays for the reports." },
  { id:"scouting", r:"work", k:"place", x:780, y:380, t:"Scouting & Recruitment", kind:"Running the selection function", c:"var(--work)", attr:"selection",
    s:"Watching players and making the fit call. You now run the selection function you once feared.",
    m:"What happens: cold fields, long drives, a judgment about a fourteen-year-old that will change their map. People who were told no are often the best at this, because they know what the no does and what it doesn't mean." },
  { id:"media", r:"work", k:"place", x:240, y:480, t:"Media & Content", kind:"Telling the game's stories", c:"var(--work)", attr:"voice",
    s:"Camera, mic, keyboard. Low cost of entry, high competition. Telling the game's stories to people who care.",
    m:"What happens: you publish, the market scores you in views and trust, you get better by doing it a thousand times. Pathway begins when someone pays you to do it. Players who can explain the game have an edge nobody can buy." },
  { id:"clubops", r:"work", k:"place", x:420, y:450, t:"Club Operations", kind:"The machinery under the map", c:"var(--work)", attr:"system",
    s:"Registrations, fields, schedules, sponsors, budgets. The machinery under the map, where most of the money decisions get made.",
    m:"What happens: a club is a small business with a season for a fiscal year. The director of operations decides more about which kids get to play than any coach does. Former Sunday league treasurers walk into this job all the time." },
  { id:"agency", r:"work", k:"place", x:600, y:480, t:"Agency & Representation", kind:"Standing between players and clubs", c:"var(--work)", attr:"fit",
    s:"Standing between players and clubs. You need to read the whole map to do this well.",
    m:"What happens: contracts, trials, phone calls at midnight, a player's family trusting you with their map. The good ones know every plate here, especially the Crossroads, because that's where most clients end up." },
  { id:"medical", r:"work", k:"place", x:240, y:620, t:"Performance & Medical", kind:"Patient to practitioner", c:"var(--work)", attr:"body",
    s:"Athletic training, physio, strength, nutrition. You've been the patient. Now you're the practitioner.",
    m:"What happens: school, licenses, a training room, a body in front of you that you understand from the inside. This is the Working Game's door into medicine proper, and a lot of people walk through it." },
  { id:"league", r:"work", k:"place", x:450, y:660, t:"League & Federation", kind:"The people who draw the map", c:"var(--work)", attr:"system",
    s:"Rules, competitions, governance. The people who decide what the map looks like for everyone else.",
    m:"What happens: meetings, policy, budgets, a thousand small rules that decide where the handoffs sit and how much they cost. If you think the system should work differently, this is the plate where that gets decided." },
  { id:"owner", r:"work", k:"place", x:770, y:630, t:"Ownership & Investment", kind:"Becoming the institution", c:"var(--path)", attr:"fit",
    s:"Owning a piece of a club or a company in the game. You become the institution that makes pathway exist for someone else.",
    m:"What happens: capital at risk, a board, a budget, and the decision about which players the club bets on. The gold road on this map exists because someone here chose to bear risk. That's the whole loop." },

  /* ---------- THE LENS ---------- */
  { id:"hobby", r:"lens", k:"lens", x:2550, y:840, t:"Hobbyists", kind:"Play, everywhere", c:"var(--play)",
    s:"Every industry has people doing it for love with no scoreboard. Garage bands, home cooks, weekend coders, kids reading anatomy for fun. That's Recreation.",
    m:"The size and health of an industry's hobbyist function predicts a lot about it. Industries that make hobbyists feel welcome have deep benches. Industries that gatekeep them run out of people." },
  { id:"markets", r:"lens", k:"lens", x:2680, y:710, t:"Markets", kind:"Test, everywhere", c:"var(--test)",
    s:"Where the work gets scored by someone else. Sales numbers, reviews, court rulings, pitch meetings, board exams. That's Competition.",
    m:"Markets reveal, they don't develop. An industry that confuses the two burns through people the way a youth club that only plays tournaments does." },
  { id:"training", r:"lens", k:"lens", x:2810, y:840, t:"Training", kind:"Learn, everywhere", c:"var(--learn)",
    s:"School, apprenticeships, licenses, reps. The function that compounds, in every field.",
    m:"Ask of any industry: where do people actually get better, and who pays for it? The answer tells you who gets to rise." },
  { id:"hiring", r:"lens", k:"lens", x:2680, y:970, t:"Hiring", kind:"Choose, everywhere", c:"var(--choose)",
    s:"Interviews, admissions, auditions, funding rounds. Strangers with needs sorting people into rooms. That's Selection.",
    m:"Same rules as a tryout. The room has a need. Fit, not worth. A no is information. Players who learned this at 14 walk into their first job interview with a ten-year head start." },
  { id:"backing", r:"lens", k:"lens", x:2860, y:1020, t:"Backing", kind:"Pathway, everywhere", c:"var(--path)",
    s:"An employer pays you. An investor funds you. A firm makes you partner. Someone bears risk on you. That is pathway in any industry.",
    m:"Until then you are on the field, and the field is where almost everyone is almost all the time. Knowing the difference between being developed and being backed is the most useful thing this map teaches." },
  { id:"medicine", r:"lens", k:"tryit", x:2580, y:1140, t:"Try it: Medicine", kind:"The five functions of a clinic", c:"#d8c6ff",
    five:["The kid who reads anatomy for fun. The volunteer at the clinic.","Board exams. Patient outcomes. Peer review.","Med school, residency, the ten thousand hours of a specialty.","The match. The fellowship. The hospital that interviews you.","A hospital or practice hires you and puts its name next to yours."],
    gave:"Reading a situation under fatigue. Acting without full information. Trusting a team you didn't pick. Losing in public and coming back the next shift." },
  { id:"building", r:"lens", k:"tryit", x:2730, y:1210, t:"Try it: Building", kind:"The five functions of a job site", c:"#d8c6ff",
    five:["Fixing things at home. Making things because you can't not.","Bids. Inspections. Whether it stands up and comes in on budget.","Apprenticeship, trade school, engineering school, the first hundred mistakes.","The crew that takes you on. The firm that hires you.","A license with your name on it. A firm that puts its reputation behind your work."],
    gave:"Sequencing: knowing what has to happen before what. Spatial reading. Doing your job so the next trade can do theirs. Working inside a system you didn't design." },
  { id:"finance", r:"lens", k:"tryit", x:2940, y:1150, t:"Try it: Finance & Founding", kind:"The five functions of capital", c:"#d8c6ff",
    five:["Tracking stocks at fourteen. Building something nobody asked for.","Returns. Revenue. The market saying yes or no every quarter.","Analyst years. Models. Mentors. A thousand pitches read.","The job. The fund that hires you. The customers who choose you.","An investor writes a check. A bank extends credit. Someone bears risk on your judgment."],
    gave:"Selection literacy: you know exactly what a no means and doesn't. Risk tolerance built on a field, not a spreadsheet. Performing while being reviewed constantly." },
  { id:"law", r:"lens", k:"tryit", x:3020, y:1010, t:"Try it: Law", kind:"The five functions of a courtroom", c:"#d8c6ff",
    five:["Mock trial. Arguing for fun. Reading contracts nobody made you read.","The courtroom. The verdict. The deal that closes or doesn't.","Law school and the long years of drafting before anyone lets you speak.","The firm. The clerkship. The client who picks you.","Partnership. Your name on the door and the firm's risk on your judgment."],
    gave:"Rules as a system to read, not a wall to hit. Advocacy under pressure. Role clarity on a team where everyone wants to be lead counsel." },
  { id:"teaching", r:"lens", k:"tryit", x:3020, y:860, t:"Try it: Teaching", kind:"The five functions of a classroom", c:"#d8c6ff",
    five:["Explaining things to friends. Tutoring. Coaching a U8 team.","Test scores. Observations. Whether the room learned.","Certification, student teaching, the first three years that break most people.","The school that hires you. The district. The tenure decision.","Tenure, or a school that builds a program around you."],
    gave:"You have been coached well and badly, and you know the difference in your body. Repetition tolerance. Leading a room without the room's permission." },
  { id:"yours", r:"lens", k:"tryit", x:3020, y:710, t:"Try it: Your Industry", kind:"Name one. Place its five functions.", c:"#fff",
    s:"Type any industry. The map will ask the five questions.", input:true },

  /* ---------- BEYOND THE GAME: attributes ---------- */
  ...ATTRS.map((a,i)=>({ id:"a_"+a.id, r:"beyond", k:"attr", x: 500 + (i%6)*400 + (i<6?0:200), y: (i<6? 2050:2180), t:a.t, kind:"Attribute", attrRef:a.id, c:"var(--beyond)" }))
];

/* roads: [from, to, "gold"?] */
const ROADS = [
  ["you","play"],["you","test"],["you","learn"],["you","choose"],
  ["pickup","a_lead"],["clubops","a_system"],["divisions","a_fit"],["you","a_fit"],
  ["play","g1"],["g1","test"],["test","g2"],["g2","learn"],["learn","g3"],["g3","choose"],["choose","g4"],["g4","play"],
  ["learn","bridge","rare"],["test","choose","rare"],["choose","recruit"],
  ["choose","bridge","gold"],["g3","notpicked"],["choose","notpicked"],["g4","pickup"],["g4","burnout"],
  ["notpicked","recruit"],["notpicked","sunday"],["notpicked","coaching"],["notpicked","a_selection"],["notpicked","learn"],
  ["injury","learn"],["injury","medical"],["injury","a_body"],
  ["money","play"],["money","scholar"],["money","futsal"],
  ["geo","learn"],["geo","sunday"],["geo","a_range"],
  ["burnout","pickup"],
  ["bridge","academy","gold"],["bridge","scholar","gold"],["bridge","pro","gold"],
  ["academy","pro","gold"],["academy","released"],["academy","recruit"],
  ["scholar","recruit","gold"],
  ["pro","released"],["pro","trials","gold"],
  ["released","trials"],["released","recruit"],["released","sunday"],["released","coaching"],["released","a_losing"],
  ["trials","semipro"],["trials","a_range"],
  ["recruit","divisions"],["recruit","walkon"],["recruit","clubintra"],["divisions","transfer"],["divisions","degree"],["walkon","degree"],["transfer","degree"],["clubintra","sunday"],
  ["degree","draft"],["degree","analysis"],["degree","a_time"],["draft","pro","gold"],["draft","semipro"],
  ["pickup","sunday"],["sunday","futsal"],["futsal","semipro"],["sunday","masters"],["masters","coachkid"],["coachkid","play"],["coachkid","coaching"],["semipro","pro","gold"],
  ["coaching","clubops"],["clubops","league"],["league","owner"],["analysis","scouting"],["scouting","agency"],["agency","owner"],["referee","league"],["referee","coaching"],["media","agency"],["media","analysis"],["medical","analysis"],
  ["owner","bridge","gold"],
  ["learn","hobby"],["hobby","markets"],["markets","training"],["training","hiring"],["hiring","backing","gold"],["backing","hobby"],
  ["hiring","medicine"],["hiring","building"],["backing","finance"],["backing","law"],["training","teaching"],["training","yours"],
  ["medicine","a_reading"],["building","a_role"],["law","a_voice"],["teaching","a_reps"],
  /* the Lens roads: what the game leaves in you, and where it is hired */
  ["a_losing","finance"],["a_losing","law"],["a_selection","hiring"],["a_lead","hiring"],["a_time","training"],["a_system","markets"],["a_range","markets"],["a_body","medicine"]
];

const PATHWAY_ARC_OUT = "M 2060 1440 Q 1800 1360 1470 1144";
const PATHWAY_ARC_IN = "M 1470 1144 Q 1400 1000 1300 850";


