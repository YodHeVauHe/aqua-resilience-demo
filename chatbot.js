/* AquaResilience guide: a simulated chat bot for the demo page.
   Answers are scripted and matched by rules in this file. There is no AI service,
   no network request, no dependency and no storage: nothing typed here leaves the browser. */
(function () {
  "use strict";

  /* Answer engine. Pure: respond(question, context) reads nothing from the page itself.
     Earlier intents win ties, so they run from the most specific to the most general.
     A term is matched from the start of a word; its weight is how strongly it points at the intent. */

  var INTENTS = [
    {
      id: "bot",
      q: "Are you a real person?",
      terms: {
        "human": 3, "ai\\b": 3, "chat ?bot": 3, "robot": 3, "bot\\b": 3, "real": 2,
        "who are you": 4, "what are you": 4, "you\\b": 1
      },
      answer: function () {
        return {
          lines: [
            "I'm a simulated guide. My answers are scripted in this page, so there is no live person and no AI model on the other end.",
            "Nothing you type is sent anywhere. I can explain the page and read the figures on it, but I can't answer questions outside that."
          ]
        };
      }
    },
    {
      id: "tour",
      q: "Walk me through it",
      terms: {
        "walk me through": 5, "walk through": 4, "tour": 4, "show me around": 5,
        "step by step": 5, "guide me": 4, "show me the page": 4
      },
      answer: function () {
        return { lines: ["Here is the page, step by step."], tour: true };
      }
    },
    {
      id: "illustrative",
      q: "Is this a real community?",
      terms: {
        "illustrative": 4, "real community": 5, "real figures": 5, "actual figures": 4,
        "actual community": 4, "made up": 4, "fake": 4, "genuine": 3, "real": 3,
        "community": 1, "figures": 1, "data": 1
      },
      answer: function () {
        return {
          lines: [
            "No. The figures in the Try scenarios are illustrative: they are not measurements from a real community.",
            "Only the numbers you type in describe your community, and the page simply calculates from them. It is not a sensor reading or a forecast."
          ]
        };
      }
    },
    {
      id: "storage",
      q: "Is my data saved?",
      terms: {
        "saved": 4, "sav(e|es|ing)\\b": 3, "stored": 2, "privacy": 4, "private": 4,
        "who can see": 3, "where does": 3, "leave this": 3, "server": 3, "upload": 3,
        "internet": 2, "anywhere": 2, "data": 1
      },
      answer: function () {
        return {
          lines: [
            "Nothing you enter leaves this browser. The figures and the actions you add stay in this page: they are not saved anywhere, and they clear when you reload or leave.",
            "This chat works the same way. Nothing you type is sent to a server.",
            "The full platform is being built to store preparedness actions where the whole response team can see them."
          ]
        };
      }
    },
    {
      id: "no-demand",
      q: "Why is coverage N/A?",
      when: function (context) { return context.status === "no-demand" ? 2 : 0; },
      terms: { "no demand": 5, "n a\\b": 4, "not applicable": 4, "zero": 2, "demand": 2 },
      answer: function (context) {
        return { lines: noDemandLines(context) };
      }
    },
    {
      id: "invalid",
      q: "Why are there no results?",
      when: function (context) { return context.valid ? 0 : 3; },
      terms: {
        "no result": 4, "waiting for valid": 5, "waiting": 4, "error": 3, "invalid": 3,
        "not work": 3, "wont work": 4, "fix the inventory": 4, "is blank": 4, "dash(es)?\\b": 2
      },
      answer: function (context) {
        if (context.valid) return { lines: ["The figures on the page are valid right now, so results are showing."] };
        return {
          lines: errorLines("The page shows dashes because some figures are not valid yet. Fix these first:", context)
        };
      }
    },
    {
      id: "offline",
      q: "What does Offline mean?",
      when: function (context, words) { return namedSource(context, words) ? 2 : 0; },
      terms: {
        "offline": 4, "excluded": 4, "not counted": 4, "limited": 3, "operational": 2,
        "not working": 3, "counted": 3, "count as": 3, "counts": 2, "broken": 3,
        "contribut": 3, "source": 1
      },
      answer: function (context, words) {
        var named = namedSource(context, words);
        var lines = [];
        if (named) lines.push(sourceLine(named));
        lines.push(
          "A source that is not working contributes nothing. Set it to **Offline** and it stays on the list but counts as **0 L**, so the readiness figure only includes water you can actually draw."
        );
        if (named) return { lines: lines };
        lines.push("**Operational** and **Limited** sources count in full, so enter the litres you can actually use for each one.");
        var offline = sourcesWith(context, "offline");
        if (!context.sources || context.sources.length === 0) {
          lines.push("You have no sources on the list yet.");
        } else if (offline.length === 0) {
          lines.push("None of your sources are offline right now.");
        } else {
          lines.push("Not counted right now:");
          offline.forEach(function (item) {
            lines.push("• " + bold(item.name) + ": " + L(item.litres) + " not counted");
          });
        }
        return { lines: lines };
      }
    },
    {
      id: "actions",
      q: "What should I do next?",
      terms: {
        "actions": 3, "action": 3, "should i do": 5, "what to do": 4, "next steps": 4,
        "next": 2, "fix": 3, "solve": 3, "resolve": 3, "get covered": 4, "be covered": 4,
        "close the gap": 4, "priority": 2, "preparedness": 3
      },
      answer: function (context) {
        if (!context.valid) {
          return { lines: errorLines("The Act panel suggests steps once the figures are valid. Fix these first:", context) };
        }
        if (!context.actions || context.actions.length === 0) {
          return {
            lines: [
              "No actions are suggested for these figures. You can add your own step in the Act panel.",
              "Type it in the box under the action list and click **Add**."
            ]
          };
        }
        var intros = {
          shortage: "The Act panel lists these steps, highest priority first:",
          covered: "Nothing is short right now, so the Act panel suggests keeping the figures honest:",
          "no-demand": "With no demand to plan for, the Act panel suggests:"
        };
        var lines = [intros[context.status] || "The Act panel suggests:"];
        context.actions.forEach(function (action) {
          lines.push("• " + bold(action.title) + " (" + plain(action.priority) + "). " + plain(action.detail));
        });
        lines.push("Click a status button to move a step from **Not started** to **In progress** to **Done**.");
        return { lines: lines };
      }
    },
    {
      id: "track",
      q: "How do I add my own action?",
      terms: {
        "action": 3, "add an action": 4, "add my own": 4, "status button": 4, "mark": 3,
        "in progress": 4, "tick": 2, "progress": 2
      },
      answer: function () {
        return {
          lines: [
            "Type your own step in the box under the action list and click **Add**.",
            "Click a status button to move an action from **Not started** to **In progress** to **Done**.",
            "Actions stay in this browser only, and loading a preset clears them."
          ]
        };
      }
    },
    {
      id: "add-source",
      q: "How do I add a source?",
      terms: {
        "add a source": 5, "more sources": 5, "another source": 4, "source": 2,
        "water point": 3, "remove": 3, "delete": 3, "add": 1
      },
      answer: function () {
        return {
          lines: [
            "A source is any water point you can draw from, such as a borehole, tank, well or intake.",
            "Click **+ Add a source**, give it a name, enter the litres you can actually use, then set its status to Operational, Limited or Offline.",
            "To remove one, click the × on its row."
          ]
        };
      }
    },
    {
      id: "shortfall",
      q: "How much more water do I need?",
      when: function (context) { return context.status === "shortage" ? 2 : 0; },
      terms: {
        "shortfall": 4, "deficit": 4, "how much": 2, "more water": 4, "more": 1, "need": 1,
        "gap": 3, "missing": 3, "extra": 1
      },
      answer: function (context) {
        var lines = [
          "The shortfall is the litres still needed to reach the end of the planning period: planning need minus available water."
        ];
        if (!context.valid) {
          return { lines: errorLines("There is no shortfall to report until the figures are valid. Fix these first:", context) };
        }
        if (context.status === "shortage") {
          lines.push(
            "For your figures it is " + bold(L(context.shortfall)) + " over " + bold(D(context.planned)) +
            ", about " + bold(L(context.shortfall / context.planned) + " a day") + "."
          );
          if (context.population) {
            var perPerson = Math.round((context.shortfall / context.planned / context.population) * 10) / 10;
            lines.push(
              "That works out at " + bold(perPerson + " L per person per day") +
              " that has to come from somewhere before the period ends."
            );
          }
        } else if (context.status === "covered") {
          lines.push(
            "Right now there is no shortfall: you have " + bold(L(context.available)) +
            " against a need of " + bold(L(context.need)) + "."
          );
        } else {
          lines.push("Right now the shortfall is **0 L**, because there is no demand to plan for.");
        }
        return { lines: lines };
      }
    },
    {
      id: "formula",
      q: "What is the formula?",
      terms: { "formula": 4, "calculat": 4, "math": 4, "equation": 4, "daily demand": 5 },
      answer: function (context) {
        var lines = [
          "Daily demand = population × litres per person per day",
          "Planning need = daily demand × planning days",
          "Days of cover = available litres ÷ daily demand",
          "Shortfall = planning need minus available litres, or 0 if there is enough",
          "Offline sources add nothing to available litres."
        ];
        if (context.valid && (context.status === "shortage" || context.status === "covered")) {
          lines.push(
            "With your figures: " + bold(
              number(context.available) + " ÷ " + number(context.daily) + " = " + context.coverage + " days"
            ) + "."
          );
        }
        return { lines: lines };
      }
    },
    {
      id: "cover",
      q: "What is days of cover?",
      terms: {
        "days? of cover\\b": 4, "coverage": 4, "how long": 3, "last": 2, "run(s)? out": 4,
        "tank": 3, "bar": 3, "water level": 3
      },
      answer: function (context) {
        var lines = [
          "Days of cover is how long the water on hand lasts at today's rate of use: available litres ÷ daily demand.",
          "It is measured against the planning period: covered if the water lasts to the end, otherwise a shortage."
        ];
        if (context.valid && (context.status === "shortage" || context.status === "covered")) {
          lines.push("Your figure is " + bold(D(context.coverage)) + " of a " + bold(context.planned + "-day") + " plan.");
        } else if (context.valid && context.status === "no-demand") {
          lines.push("With no demand to cover, days of cover show as N/A.");
        } else {
          lines.push("Enter valid figures to see yours.");
        }
        lines.push(
          "The tank and the bar show the same share of the planning period: the water level rises as the days of cover do."
        );
        return { lines: lines };
      }
    },
    {
      id: "status",
      q: "Why is there a shortage?",
      terms: {
        "why": 3, "reason": 3, "short\\b": 3, "shortage": 2, "covered\\b": 3, "status": 3,
        "badge": 3, "reading": 2, "result": 1, "mean": 1, "explain": 1, "do i have": 4
      },
      answer: function (context) {
        if (!context.valid) {
          return { lines: errorLines("The page is waiting for valid figures, so there is no status to explain yet. Fix these first:", context) };
        }
        if (context.status === "shortage") {
          var short = [
            "Stored water covers " + bold(D(context.coverage)) + ", but the plan is " + bold(D(context.planned)) +
              ". That is a **shortage**.",
            "You have " + bold(L(context.available)) + " on hand and need " + bold(L(context.need)) +
              " for the whole period, which leaves a shortfall of " + bold(L(context.shortfall)) + "."
          ];
          if (sourcesWith(context, "offline").length > 0) short.push(offlineLine(context));
          return { lines: short };
        }
        if (context.status === "covered") {
          var spare = context.available - context.need;
          return {
            lines: [
              "Stored water covers " + bold(D(context.coverage)) + ", which meets the plan of " + bold(D(context.planned)) +
                ". That is **covered**.",
              spare > 0
                ? "You have " + bold(L(context.available)) + " against a need of " + bold(L(context.need)) +
                  ", leaving " + bold(L(spare)) + " to spare."
                : "You have " + bold(L(context.available)) + ", which is exactly what the period needs.",
              "Covered means the water on hand lasts to the end of the planning period. It does not mean the figures are verified, so recheck them as the Act panel suggests."
            ]
          };
        }
        if (context.status === "no-demand") return { lines: noDemandLines(context) };
        return {
          lines: [
            "I can't read a status from this page yet.",
            context.summary ? "The Readiness panel says: " + plain(context.summary) : "Enter figures in the Assess panel first."
          ]
        };
      }
    },
    {
      id: "litres",
      q: "How many litres per person per day?",
      terms: {
        "litres? per person": 5, "litre": 2, "sphere": 4, "per person": 3, "standard": 2,
        "guideline": 3, "minimum": 2, "how much water": 4, "enough": 2
      },
      answer: function (context) {
        var lines = [
          "The Sphere Handbook gives **15 litres per person per day** as the basic survival quantity.",
          "That is the figure to start from. If your plan assumes more water for each person, enter that instead."
        ];
        if (context.litres != null && context.population != null) {
          lines.push(
            "You entered " + bold(context.litres + " litres per person per day") +
              ". Multiplied by the population, it gives a daily demand of " + bold(L(context.daily)) + "."
          );
        }
        return { lines: lines };
      }
    },
    {
      id: "fields",
      q: "What do I enter?",
      terms: {
        "enter": 2, "field": 2, "input": 2, "population": 4, "planning day": 4,
        "planning period": 4, "people": 2, "what goes in": 4
      },
      answer: function (context, words) {
        var fields = [
          { terms: ["population", "people"], text: "**Population**: the number of people to plan for." },
          { terms: ["litres", "litre"], text: "**Litres per person per day**: daily use for each person. 15 is the basic survival quantity in the Sphere Handbook." },
          { terms: ["planning days", "planning period", "planning day"], text: "**Planning days**: the length of the period you are planning for. Days of cover are measured against it." }
        ];
        /* The field the question names comes first. */
        var named = fields.filter(function (field) {
          return field.terms.some(function (term) { return pattern(term).test(words); });
        });
        var lines = ["Three figures set the demand:"];
        named.concat(fields.filter(function (field) { return named.indexOf(field) === -1; })).forEach(function (field) {
          lines.push("• " + field.text);
        });
        lines.push("Then list each water source with the litres you can actually use.");
        return { lines: lines };
      }
    },
    {
      id: "presets",
      q: "What are the Try buttons?",
      terms: {
        "preset": 4, "try button": 5, "try menu": 5, "scenario": 3, "example": 2,
        "sample": 2, "blank": 3, "try": 2, "button": 1
      },
      answer: function () {
        return {
          lines: [
            "The Try menu at the top loads three illustrative scenarios:",
            "• **Shortage**: a community whose water will not last the planning period.",
            "• **Covered**: one whose water lasts the whole period.",
            "• **Blank**: clears every field so you can enter your own figures.",
            "Loading a preset also resets the preparedness actions."
          ]
        };
      }
    },
    {
      id: "credits",
      q: "Who made this?",
      terms: {
        "who made": 4, "who built": 4, "creator": 4, "author": 3, "credit": 3,
        "github": 4, "open source": 5, "licen[cs]e": 4, "terence": 4, "repo": 3,
        "source code": 5, "code": 2
      },
      answer: function () {
        return {
          lines: [
            "The idea and original project come from **Terence-Sseremba/aqua-resilience**, an open-source project under the MIT licence.",
            "This demo is a separate front end that adapts its brand mark, palette and copy."
          ]
        };
      }
    },
    {
      id: "roadmap",
      q: "What is built so far?",
      terms: {
        "roadmap": 4, "notion": 4, "full platform": 4, "whole product": 4, "being built": 4,
        "what is built": 4, "whats built": 4, "built so far": 5, "future": 3, "coming": 3,
        "when will": 3, "pilot": 3, "coordinate\\b": 3, "features": 2, "integrat": 2
      },
      answer: function () {
        return {
          lines: [
            "This page is a demo of the front end, built for a presentation.",
            "The full platform is being built in separate parts: a mobile water inventory, the readiness calculation, a dashboard, and preparedness actions stored where the whole response team can see them. That last part is the Coordinate step, and Notion is where those actions will be kept.",
            "Proposed next: a first community pilot with one real inventory and one real action list, then offline use and early shortage warnings."
          ]
        };
      }
    },
    {
      id: "contact",
      q: "How do I report a problem?",
      terms: {
        "contact": 4, "feedback": 4, "report": 2, "bug": 3, "issue": 1, "support": 4,
        "email": 3
      },
      answer: function () {
        return {
          lines: [
            "This demo has no contact form or support inbox.",
            "The page footer links to the original project on GitHub."
          ]
        };
      }
    },
    {
      id: "how-work",
      q: "How does this work?",
      terms: {
        "how": 1, "work": 2, "it work": 3, "use this": 3, "using": 2,
        "us(e|es|ed|ing)\\b": 1, "does it do": 4, "assess": 2, "flow": 2, "process": 2
      },
      answer: function () {
        return {
          lines: [
            "The page follows three moves: Assess, See, Act.",
            "• **Assess**: enter the population, litres per person per day, planning days and each water source.",
            "• **See**: the page counts available litres, daily demand, days of cover and the shortfall, then shows Covered or Shortage.",
            "• **Act**: follow the preparedness actions and move each one from Not started to In progress to Done.",
            "Say **Walk me through it** to see each step highlighted."
          ]
        };
      }
    },
    {
      id: "what",
      q: "What is this?",
      terms: {
        "what is this": 5, "what is it": 4, "this (site|page|app|tool|demo)": 4,
        "about": 3, "aquaresilience": 3, "purpose": 4, "tell me": 2, "does": 1,
        "do": 1, "this": 1, "what": 1
      },
      answer: function () {
        return {
          lines: [
            "AquaResilience is a community water resilience platform. It helps communities anticipate water shortages, manage available resources and coordinate preparedness actions.",
            "This page is a demo of the front end. You enter the people, the water they need and the sources on hand, and it counts the days of cover, the shortfall and the next actions."
          ]
        };
      }
    },
    {
      id: "help",
      q: "Help",
      terms: { "help": 4, "what can you do": 5, "what can i ask": 5, "options": 3, "menu": 3 },
      answer: function () {
        return { lines: ["I can explain how this page works and read the figures already on it. Try one of these:"] };
      }
    },
    {
      id: "greet",
      terms: { "hi\\b": 3, "hello": 4, "hey": 3, "good (morning|afternoon|evening)": 4 },
      answer: function () {
        return { lines: ["Hello. Ask me about this page: how it works, what your result means or what to do next."] };
      }
    },
    {
      id: "thanks",
      terms: { "thank": 4 },
      answer: function () {
        return { lines: ["You're welcome. Ask anything else about the page."] };
      }
    },
    {
      id: "bye",
      terms: { "bye": 4, "goodbye": 4, "see you": 3 },
      answer: function () {
        return { lines: ["Goodbye. I'm here if you need me again."] };
      }
    }
  ];

  function normalise(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(/['\u2019]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  var patterns = {};
  function pattern(term) {
    if (!patterns[term]) patterns[term] = new RegExp("\\b" + term);
    return patterns[term];
  }

  /* The state of the page only tips a question towards an intent it already resembles. */
  function scoreIntent(intent, words, context) {
    var score = 0;
    for (var term in intent.terms) {
      if (pattern(term).test(words)) score += intent.terms[term];
    }
    return score === 0 ? 0 : score + (intent.when ? intent.when(context, words) : 0);
  }

  function lead(context) {
    var leads = {
      shortage: "Why is there a shortage?",
      covered: "What does Covered mean?",
      "no-demand": "Why is coverage N/A?"
    };
    return context.valid && leads[context.status] ? leads[context.status] : "Why are there no results?";
  }

  function follow(context) {
    var sets = {
      shortage: ["How much more water do I need?", "What should I do next?", "Why is there a shortage?", "What is the formula?"],
      covered: ["What should I do next?", "Why am I covered?", "What is the formula?", "What does Offline mean?"],
      "no-demand": ["Why is coverage N/A?", "What should I do next?", "What do I enter?"]
    };
    return context.valid && sets[context.status]
      ? sets[context.status]
      : ["Why are there no results?", "What do I enter?", "Walk me through it"];
  }

  /* At most three follow-up questions, never the one just asked, and always at least two. */
  function pickChips(context, wanted, words) {
    var pool = wanted || follow(context);
    var asked = normalise(words);
    var chips = pool.filter(function (chip, index) {
      return pool.indexOf(chip) === index && normalise(chip) !== asked;
    });
    ["How does this work?", "Walk me through it"].forEach(function (extra) {
      if (chips.length < 2) chips.push(extra);
    });
    return chips.slice(0, 3);
  }

  function fallback(words, context) {
    var near = INTENTS.filter(function (intent) { return intent.q; }).map(function (intent) {
      return { q: intent.q, score: scoreIntent(intent, words, context) };
    }).filter(function (item) { return item.score >= 1; });
    near.sort(function (a, b) { return b.score - a.score; });
    return {
      intent: null,
      lines: ["I didn't catch that. I'm a simulated guide with scripted answers, so I may not have one for that.", "Things I can answer:"],
      chips: pickChips(context, near.map(function (item) { return item.q; }), words)
    };
  }

  /* One strong keyword or two weak ones are needed before a question is answered. */
  function respond(question, context) {
    var ctx = context || {};
    var words = normalise(question);
    var best = null;
    var bestScore = 0;
    INTENTS.forEach(function (intent) {
      var score = scoreIntent(intent, words, ctx);
      if (score > bestScore) { best = intent; bestScore = score; }
    });
    if (bestScore < 2) return fallback(words, ctx);
    var reply = best.answer(ctx, words);
    return {
      intent: best.id,
      lines: reply.lines,
      chips: pickChips(ctx, reply.chips, words),
      tour: reply.tour === true
    };
  }

  function greeting(context) {
    return {
      lines: [
        "Hello. I'm a simulated guide with scripted answers, so there is no live person or AI on the other end.",
        "I can explain this page and read the figures already on it. Nothing you type leaves this browser."
      ],
      chips: ["How does this work?", "Walk me through it", lead(context)]
    };
  }

  /* Reply helpers */

  function L(value) {
    return value == null ? "--" : Math.round(value).toLocaleString("en-US") + " L";
  }
  function number(value) {
    return Math.round(value).toLocaleString("en-US");
  }
  function D(value) {
    return value == null ? "--" : value + " days";
  }
  function plain(text) {
    return String(text == null ? "" : text).replace(/\*/g, "").trim();
  }
  function bold(text) {
    return "**" + plain(text) + "**";
  }

  function errorLines(prefix, context) {
    var lines = [prefix];
    var errors = context.errors && context.errors.length ? context.errors : ["Check the figures in the Assess panel."];
    errors.slice(0, 4).forEach(function (message) { lines.push("• " + plain(message)); });
    return lines;
  }

  function noDemandLines(context) {
    var zero = [];
    if (context.population === 0) zero.push("Population is zero");
    if (context.litres === 0) zero.push("Litres per person per day is zero");
    var cause = zero.length === 1 ? zero[0] : "Population or litres per person per day is zero";
    return [
      cause + ", so there is no demand to cover. Days of cover do not apply, which is why the reading shows N/A.",
      "Raise one of those figures above zero to see a result."
    ];
  }

  function sourcesWith(context, status) {
    return (context.sources || []).filter(function (item) { return item.status === status; });
  }

  function joinNames(names) {
    if (names.length <= 1) return names[0] || "";
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  function offlineLine(context) {
    var offline = sourcesWith(context, "offline");
    var names = bold(joinNames(offline.map(function (item) { return plain(item.name); })));
    var total = offline.reduce(function (sum, item) { return sum + (item.litres || 0); }, 0);
    if (offline.length === 1) return names + " is offline, so its " + L(total) + " count as nothing.";
    return names + " are offline, so their " + L(total) + " count as nothing.";
  }

  function namedSource(context, words) {
    return (context.sources || []).filter(function (item) {
      var name = normalise(item.name);
      return name.length >= 3 && words.indexOf(name) !== -1;
    })[0] || null;
  }

  function sourceLine(item) {
    var name = bold(item.name);
    if (item.status === "offline") {
      return name + " is offline, so its " + L(item.litres) + " are not counted. Set it to Operational or Limited once it is working to count them.";
    }
    if (item.status === "limited") {
      return name + " is limited, so its " + L(item.litres) + " count at the value you entered.";
    }
    return name + " is operational, so its " + L(item.litres) + " count in full.";
  }

  /* Page adapter. Reads the figures the demo has already calculated and displayed,
     so the guide's numbers are the ones on screen. Selectors follow index.html. */

  function readContext() {
    var badge = document.getElementById("status-badge");
    var errors = document.getElementById("errors");
    if (!badge || !errors) {
      return { valid: false, errors: ["The readiness figures are not on this page."], sources: [], actions: [] };
    }
    function text(id) {
      var node = document.getElementById(id);
      return node ? node.textContent : "";
    }
    function shown(id) {
      var digits = text(id).replace(/[^\d.]/g, "");
      return digits === "" ? null : Number(digits);
    }
    function entered(id) {
      var node = document.getElementById(id);
      var raw = node ? node.value.trim() : "";
      var value = Number(raw);
      return raw === "" || !isFinite(value) ? null : value;
    }
    function field(li, selector) {
      var node = li.querySelector(selector);
      return node ? node.textContent : "";
    }
    var statusText = badge.textContent.toLowerCase();
    var sources = [];
    var actions = [];
    document.querySelectorAll("#resources > li").forEach(function (li) {
      var name = li.querySelector(".name");
      var litres = li.querySelector(".litres");
      var active = li.querySelector(".seg button.on");
      var raw = litres ? litres.value.trim() : "";
      sources.push({
        name: name ? name.value : "",
        litres: /^\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : null,
        status: active ? active.getAttribute("data-status") : "operational"
      });
    });
    document.querySelectorAll("#actions > li.action").forEach(function (li) {
      actions.push({
        title: field(li, ".action-text b"),
        detail: field(li, ".action-text span"),
        priority: field(li, ".priority")
      });
    });
    return {
      valid: errors.hidden,
      errors: errors.hidden ? [] : errors.textContent.split("\n").filter(Boolean),
      status: statusText === "covered" ? "covered" : statusText === "shortage" ? "shortage" : statusText === "no demand" ? "no-demand" : null,
      coverage: shown("coverage"),
      planned: shown("planned"),
      available: shown("available"),
      daily: shown("daily"),
      need: shown("need"),
      shortfall: shown("shortfall"),
      population: entered("population"),
      litres: entered("litres"),
      sources: sources,
      actions: actions,
      summary: text("summary")
    };
  }

  /* Widget */

  var TOUR = [
    { target: ".card.inputs", title: "Assess", text: "Enter the population, litres per person per day and the planning days." },
    { target: "#resources", alt: "#add", title: "Water sources", text: "List each source with the litres you can actually use. Offline sources count as 0." },
    { target: ".card[aria-labelledby='result-title']", title: "See", text: "Days of cover, the shortfall and whether the period is covered." },
    { target: ".card[aria-labelledby='actions-title']", title: "Act", text: "Suggested steps with a priority. Click a status to move one along." },
    { target: ".presets", title: "Try", text: "Shortage, Covered and Blank load illustrative scenarios." }
  ];

  var SVG = {
    drop:
      '<svg viewBox="0 0 256 256" aria-hidden="true"><defs><clipPath id="aq-drop-clip"><path d="M128 22C128 22 46 118 46 166a82 82 0 0 0 164 0C210 118 128 22 128 22Z" /></clipPath></defs>' +
      '<path fill="currentColor" fill-opacity="0.4" d="M128 22C128 22 46 118 46 166a82 82 0 0 0 164 0C210 118 128 22 128 22Z" />' +
      '<g clip-path="url(#aq-drop-clip)" fill="none" stroke="currentColor" stroke-width="16"><path d="M30 154c22-18 44-18 66 0s44 18 66 0 44-18 66 0" /><path d="M30 198c22-18 44-18 66 0s44 18 66 0 44-18 66 0" /></g></svg>',
    bubble:
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>',
    send:
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>'
  };

  var root = null;
  var launcher = null;
  var ui = null;
  var opened = false;
  var reduced = false;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* Only the guide's own **bold** markup. Everything else, including source names
     typed by the user, is rendered as plain text. */
  function renderRich(node, line) {
    line.split(/\*\*(.+?)\*\*/).forEach(function (part, index) {
      if (!part) return;
      node.appendChild(index % 2 ? el("b", null, part) : document.createTextNode(part));
    });
  }

  function renderLines(message, lines) {
    var list = null;
    lines.forEach(function (line) {
      if (line.charAt(0) === "\u2022") {
        if (!list) { list = el("ul", "aq-list"); message.appendChild(list); }
        var item = el("li");
        renderRich(item, line.slice(2));
        list.appendChild(item);
        return;
      }
      list = null;
      var paragraph = el("p", "aq-line");
      renderRich(paragraph, line);
      message.appendChild(paragraph);
    });
  }

  function scrollLog() {
    ui.log.scrollTop = ui.log.scrollHeight;
  }

  function setChips(chips) {
    var old = ui.log.querySelector(".aq-chips");
    if (old) old.remove();
    if (!chips.length) return;
    var box = el("div", "aq-chips");
    chips.forEach(function (chip) { box.appendChild(el("button", "aq-chip", chip)); });
    ui.log.appendChild(box);
    scrollLog();
  }

  function post(reply) {
    var message = el("div", "aq-msg aq-msg-bot");
    renderLines(message, reply.lines);
    ui.log.appendChild(message);
    scrollLog();
    setChips(reply.chips || []);
  }

  /* The input keeps its focus while the guide is "typing"; a send during that time is ignored. */
  function setBusy(busy) {
    ui.busy = busy;
    ui.log.setAttribute("aria-busy", String(busy));
    var chips = ui.log.querySelector(".aq-chips");
    if (chips) {
      Array.prototype.forEach.call(chips.children, function (chip) { chip.disabled = busy; });
    }
  }

  function ask(question) {
    var text = String(question == null ? "" : question).trim();
    if (!text || ui.busy) return;
    ui.input.value = "";
    /* The answer is fixed at the moment of asking, from the figures then on screen. */
    var reply = respond(text, readContext());
    ui.log.appendChild(el("div", "aq-msg aq-msg-user", text));
    setBusy(true);
    scrollLog();
    var typing = el("div", "aq-typing");
    typing.setAttribute("aria-hidden", "true");
    [0, 1, 2].forEach(function () { typing.appendChild(el("i")); });
    ui.log.appendChild(typing);
    scrollLog();
    window.setTimeout(function () {
      typing.remove();
      post(reply);
      setBusy(false);
      if (reply.tour && opened) startTour();
    }, reduced ? 40 : Math.min(1200, 300 + reply.lines.join("").length));
  }

  /* Walkthrough: the panel shrinks to a bar so the highlighted part of the page stays visible. */

  function targetOf(step) {
    var target = document.querySelector(step.target);
    if (target && (!step.alt || target.clientHeight > 0)) return target;
    return step.alt ? document.querySelector(step.alt) : null;
  }

  function leaveTour() {
    if (ui.tourTarget) ui.tourTarget.classList.remove("aq-focus");
    ui.tourTarget = null;
    root.classList.remove("is-peek");
  }

  function tourStep() {
    if (ui.tourTarget) ui.tourTarget.classList.remove("aq-focus");
    ui.tourTarget = null;
    while (ui.tourIndex < TOUR.length && !targetOf(TOUR[ui.tourIndex])) ui.tourIndex += 1;
    if (ui.tourIndex === TOUR.length) {
      leaveTour();
      post({ lines: ["That is the flow: Assess, See, Act. Ask me about any step, or type your own question."], chips: pickChips(readContext(), null, "") });
      ui.input.focus();
      return;
    }
    var step = TOUR[ui.tourIndex];
    ui.tourTarget = targetOf(step);
    ui.tourTarget.classList.add("aq-focus");
    ui.tourTarget.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    ui.tourStep.textContent = "Step " + (ui.tourIndex + 1) + " of " + TOUR.length + " \u00b7 " + step.title;
    ui.tourBody.textContent = step.text;
    ui.tourNext.textContent = ui.tourIndex === TOUR.length - 1 ? "Finish" : "Next";
    ui.tourNext.focus();
  }

  function startTour() {
    if (!TOUR.some(function (step) { return targetOf(step); })) {
      post({
        lines: ["I can't highlight this page, but it follows three moves: Assess, See, Act. Ask **How does this work?** for an explanation."],
        chips: pickChips(readContext(), null, "")
      });
      return;
    }
    ui.tourIndex = 0;
    root.classList.add("is-peek");
    tourStep();
  }

  function stopTour() {
    leaveTour();
    ui.input.focus();
  }

  function setOpen(open) {
    opened = open;
    root.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute("aria-expanded", String(open));
    if (!open) {
      leaveTour();
      launcher.focus();
      return;
    }
    if (!ui.greeted) {
      ui.greeted = true;
      post(greeting(readContext()));
    }
    ui.input.focus();
  }

  function build() {
    root = el("div", "aq-chat");
    launcher = el("button", "aq-launcher");
    /* Static markup only: nothing typed by the user is ever written as HTML. */
    root.innerHTML =
      '<section class="aq-panel" id="aq-chat-panel" role="dialog" aria-modal="false" aria-labelledby="aq-chat-title">' +
        '<header class="aq-head">' +
          '<span class="aq-mark">' + SVG.drop + '</span>' +
          '<div class="aq-id"><b id="aq-chat-title">Aqua guide</b><small>Simulated · scripted answers</small></div>' +
          '<button type="button" class="aq-close" aria-label="Close chat">&times;</button>' +
        '</header>' +
        '<div class="aq-log" role="log" aria-live="polite" aria-label="Chat with the guide"></div>' +
        '<form class="aq-compose">' +
          '<input class="aq-input" type="text" maxlength="200" autocomplete="off" placeholder="Ask about this page" aria-label="Ask the guide" />' +
          '<button type="submit" class="aq-send" aria-label="Send">' + SVG.send + '</button>' +
        '</form>' +
        '<div class="aq-tour">' +
          '<p class="aq-tour-text"><span class="aq-tour-n"></span> <span class="aq-tour-body"></span></p>' +
          '<div class="aq-tour-actions">' +
            '<button type="button" class="aq-btn-ghost aq-tour-stop">Stop</button>' +
            '<button type="button" class="aq-btn aq-tour-next">Next</button>' +
          '</div>' +
        '</div>' +
      '</section>';
    root.hidden = true;
    launcher.type = "button";
    launcher.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "aq-chat-panel");
    launcher.setAttribute("aria-label", "Open the guide chat");
    launcher.innerHTML = SVG.bubble + "<span>Ask</span>";
    document.body.appendChild(root);
    document.body.appendChild(launcher);
    ui = {
      log: root.querySelector(".aq-log"),
      input: root.querySelector(".aq-input"),
      send: root.querySelector(".aq-send"),
      form: root.querySelector(".aq-compose"),
      close: root.querySelector(".aq-close"),
      tourNext: root.querySelector(".aq-tour-next"),
      tourStop: root.querySelector(".aq-tour-stop"),
      tourStep: root.querySelector(".aq-tour-n"),
      tourBody: root.querySelector(".aq-tour-body"),
      busy: false,
      greeted: false,
      tourIndex: -1,
      tourTarget: null
    };
  }

  function init() {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    build();
    launcher.addEventListener("click", function () { setOpen(true); });
    ui.close.addEventListener("click", function () { setOpen(false); });
    ui.form.addEventListener("submit", function (event) { event.preventDefault(); ask(ui.input.value); });
    /* Focus moves to the input before the chip that was clicked is replaced. */
    ui.log.addEventListener("click", function (event) {
      var chip = event.target.closest(".aq-chip");
      if (!chip) return;
      ui.input.focus();
      ask(chip.textContent);
    });
    root.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
    });
    ui.tourNext.addEventListener("click", function () { ui.tourIndex += 1; tourStep(); });
    ui.tourStop.addEventListener("click", stopTour);
    document.body.classList.add("aq-chat-on");
    if (window.location.hash === "#ask") setOpen(true);
    else launcher.hidden = false;
  }

  var api = {
    respond: respond,
    greeting: greeting,
    readContext: readContext,
    open: function () { setOpen(true); },
    close: function () { setOpen(false); }
  };
  if (typeof document !== "undefined" && document.body) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  (typeof window !== "undefined" ? window : globalThis).AquaChat = api;
})();
