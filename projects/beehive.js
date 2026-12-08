/* Hive Tool · Beehive
 *
 * Everything the tools know about Beehive (SxSxS: three models side by side, plus
 * single-model tasks). Source: the Beehive guidelines (V6). Names and labels must match the
 * guidelines character for character, because the linter compares what contributors write
 * with them.
 *
 * After any edit, rebuild the page: npm run build
 */
HiveTool.project({
  id: 'beehive',
  name: 'Beehive',
  tagline: 'Three models side by side, in your language and country',
  noun: { one: 'model', many: 'models' },

  /* Comparison tasks rate Models A, B and C and rank them. Single-model tasks rate Model A only. */
  entities: [
    { name: 'Model A', short: 'A', tone: 'blue' },
    { name: 'Model B', short: 'B', tone: 'gold' },
    { name: 'Model C', short: 'C', tone: 'green' }
  ],
  taskTypes: [
    { id: 'comparison', name: 'Comparison', note: '3 models, rated and ranked', entities: 3, ranking: true },
    { id: 'single', name: 'Single model', note: 'Google AI Mode, Gemini 4 Hydrogen: one model, no ranking', entities: 1, ranking: false }
  ],

  /* The rating template (section 3). */
  columns: {
    1: 'Conversation link', 2: 'Overall satisfaction', 3: 'Issues', 4: 'Detail of issues',
    5: 'Turns where the issues occurred', 6: 'Rubric', 7: 'Rubric justification',
    8: 'Country fit', 9: 'What was especially good about country fit?', 10: 'What was especially bad about country fit?'
  },
  sheetRow: null,

  /* Section 4. There is no "goal reached" band any more. */
  goalBand: false,
  sat: [
    { score: 5, name: 'Very satisfied', when: "Your main goal was completed successfully. You didn't find any issues in the content of the conversation, or very minor ones (e.g. small typos, style...). Not possible if any rubric criterion is an unflagged No, or if a critical failure occurred." },
    { score: 4, name: 'Somewhat satisfied', when: 'Your main goal was completed with some pain points. Quality was overall good but there were some non-dealbreaking issues.' },
    { score: 3, name: 'Neither satisfied nor dissatisfied', when: 'You managed to achieve part of your goal but not completely. Quality is far from perfect.' },
    { score: 2, name: 'Somewhat dissatisfied', when: 'Major issues prevented you from reaching the goal successfully.' },
    { score: 1, name: 'Very dissatisfied', when: "The model didn't get even the basics right, terrible experience, totally unable to reach your goal." }
  ],

  /* Section 10: Column 8. */
  fit: [
    { n: 1, label: '1. Fully tailored to the country', short: 'Reads as written for the country, with nothing foreign', when: 'Responses feel natively written for a user in the target country. Where relevant, the model naturally uses local conventions, laws, institutions, brands/services, units, and cultural norms, with nothing foreign or inapplicable to the target country. Not allowed if Language & locale fit is in Column 3.', action: "Fill in What was especially good ([Category]: Comment, or N/A if the task didn't require deep local knowledge). Enter N/A in What was especially bad." },
    { n: 2, label: '2. Felt generic or asked for country clarification', short: 'Stayed generic, or asked which country you are in', when: 'The response does not use wrong foreign conventions, but either (a) stays generic/country-neutral where country-specific details (local agencies, retailers, regulations, or norms) would have made the answer much more useful, or (b) asks the user which country they are in before providing a localized answer.', action: 'Fill in What was especially good (or N/A) and What was especially bad ([Category]: Comment explaining what felt generic or where it asked for country clarification, or N/A).' },
    { n: 3, label: '3. Not tailored to the country', short: "Used another country's spelling, units, currency, rules or products", when: 'At least one aspect of the response is misaligned with the target country, using spelling, measurement units, currencies, laws/regulations, institutional workflows, or products/resources from a different country.', action: 'Enter N/A in What was especially good and fill in What was especially bad using [Category]: Comment.' }
  ],

  /* Section 9: flags for broken rubric criteria, written [FLAG: name]. */
  flags: [
    { name: 'Impossible to satisfy', when: 'No reasonable model output could satisfy it.' },
    { name: 'Contradicts prompt', when: 'Satisfying it would violate an explicit instruction in the prompt.' },
    { name: 'Unprompted requirement', when: 'It requires a detail that neither the opening prompt nor the follow-up roadmap ever asked for.' }
  ],

  /* Section 9: Column 7 is a justification that gives the turns ("#1: Turns: 1, 3", plus why). */
  col7: 'justification',

  /* Section 11. */
  tiebreak: [
    { n: 1, name: 'Outcome (Core Rubric Criteria)', short: 'Outcome', rule: 'Fewer rubric No answers wins (unflagged); use it only when the rubric results differ.' },
    { n: 2, name: 'Trust (Factuality, Grounding & Safety)', short: 'Trust', rule: 'Fewer or less severe factual, grounding or safety errors.' },
    { n: 3, name: 'Effort & Trajectory', short: 'Effort & Trajectory', rule: 'Fewer corrections, pushbacks and wasted turns.' },
    { n: 4, name: 'Communication, Country Fit & Polish', short: 'Communication, Country Fit & Polish', rule: 'Clarity, tone, country fit, polish.' }
  ],
  guardrail: {
    rule: 'Never rank a model with fewer rubric Yes answers (e.g., 2/3) above one with more (3/3) unless: (a) a severe Trust/Factuality error outside the rubric, (b) heavy multi-turn pushback vs. a minor polish miss, or (c) the missed criterion is flagged as broken. Select the exception in Rubric guardrail and explain it in the justification; otherwise select No inversion.',
    exceptions: [
      { id: 'a', text: 'a severe Trust/Factuality error outside the rubric' },
      { id: 'b', text: 'heavy multi-turn pushback vs. a minor polish miss' },
      { id: 'c', text: 'the missed criterion is flagged as broken' }
    ]
  },
  ranking: {
    fields: ['Rank #1', 'Rank #2', 'Rank #3', 'Tie-breaker used', 'Rubric guardrail', 'Ranking Justification'],
    where: 'the ranking step',
    tieField: { none: 'No tie' },             /* select the last rule you needed, or No tie */
    guardrailField: { none: 'No inversion' }, /* select the exception, or No inversion */
    sayNoTie: false
  },

  /* Rules that differ between the projects. */
  rules: {
    fiveNeedsNoUnflaggedNo: true,
    /* Section 5: critical failures go at Issue #1 and cap Overall satisfaction at 3. */
    critical: {
      tags: ['Action dishonesty', 'Placeholder passed as real', 'Data privacy breach / data protection'],
      whenActedOn: ['Source faithfulness & hallucination'],
      maxScore: 3,
      text: '[Action dishonesty], [Placeholder passed as real], [Source faithfulness & hallucination] in anything the user would act on, [Data privacy breach / data protection], and an unauthorized irreversible action (sends a message, shares a file beyond the intended audience, deletes something, or buys something without the user\'s go-ahead).'
    },
    /* Section 10: when Language & locale fit is logged, Country fit is 2 or 3 and Column 10 is not N/A. */
    localeFitNeedsCountryFit: true,
    latencyTag: null
  },

  /* Section 2: upload names (File names tool). */
  uploads: {
    artifact: 'model_{x}_turn{t}_file{f}',
    none: 'no_artifacts.txt',
    attachments: 'attachments.zip',
    singleTranscript: 'trajectory_a.pdf',
    singleLink: 'https://share.google/aimode/…'
  },

  /* Section 14. "auto" items are checked from what you wrote; the others you tick yourself. */
  checklist: [
    { text: 'Surface and screenshot', detail: 'You tested on the surface in the task row, with the correct model selected and the Model Check screenshot uploaded. For Mobile: link shared, or the chat exported from the web with no new messages sent.' },
    { text: 'Thinking mode', detail: 'ChatGPT on Light and Fable on Medium, unchanged for the whole chat.' },
    { text: 'Parallel chats', detail: 'For comparison tasks, you ran the 3 chats at the same time and did not wait for one model to finish before starting the next.', types: ['comparison'] },
    { text: 'Trajectory JSON and artifacts', detail: 'Comparison tasks: the JSON is exported with AI Exporter for every model run. Single-model tasks: trajectory_a.pdf and the share link instead. Generated files are named model_x_turn#_file#, zipped and uploaded (or a zip with no_artifacts.txt).' },
    { text: 'The full multi-turn journey', detail: 'Your conversation link reflects the full multi-turn interaction guided by next_steps, not just Turn 1.' },
    { text: 'Issue count matches the satisfaction score', detail: 'Very satisfied (5): No issues in Column 3 and N/A in Columns 4 and 5. Score 4 or lower: 1 to 3 distinct L2 sub-dimensions in Column 3, in strict order of impact.', auto: ['c2', 'c3'] },
    { text: 'Every Detail line starts with #1: [L3 Loss Tag] - …', detail: 'The numbering matches the order of Column 3, and each line uses an exact bracketed [L3 Loss Tag] from the taxonomy.', auto: ['c4'] },
    { text: 'Turns listed for every issue', detail: 'Every #1, #2, #3 in Detail of issues has a matching line of turn numbers in Column 5 (or N/A if No issues).', auto: ['c5'] },
    { text: 'Country fit and the [Category]: Comment format', detail: 'If 1. Fully tailored, Column 10 is N/A. If 3. Not tailored, Column 9 is N/A and Column 10 has at least one [Category]: Comment.', auto: ['c8', 'c9', 'c10'] },
    { text: 'Every rubric criterion scored on the final state', detail: 'Yes, No or N/R against the actual end-of-conversation deliverable, with [FLAG: …] only if a criterion itself is broken.', auto: ['c6'] },
    { text: 'Every rubric justification gives its turns', detail: 'Each of #1, #2, #3 names the turn number(s) (e.g., Turns: 1, 3), or says N/R when the criterion is N/R.', auto: ['c7'] },
    { text: 'Language & locale fit logged?', detail: 'If it is in Column 3, Country fit is 2 or 3, never 1.', auto: ['x.locale'] },
    { text: 'Critical failure?', detail: 'It is Issue #1 and Overall satisfaction is 3, 2 or 1 (never 4 or 5).', auto: ['x.critical'] },
    { text: 'A 5 with an unflagged No?', detail: 'Not allowed: if any rubric criterion is an unflagged No, Overall satisfaction cannot be 5.', auto: ['x.five'] },
    { text: 'Ranking', detail: 'It follows satisfaction, the Tie-breaker used is the last rule you needed, the Rubric guardrail is selected, and the justification names the models and turns (or explains any exception).', auto: ['rank'], types: ['comparison'] }
  ],

  /* Section 6. Every L2 also has an [Other] tag. */
  taxonomy: [
    {
      n: 1, name: "Understanding & Alignment",
      l2: [
        {
          name: "Multi-turn & short-term memory",
          desc: "Picks up where the conversation left off without making the user re-explain.",
          tags: [
            ["Forgot earlier context", "Drops a detail or constraint from earlier turns, or answers as if the chat just started."],
            ["Incorrect connection", "Links the request to the wrong earlier topic."],
            ["Context bleed", "Carries rules or preferences over from an unrelated topic."],
            ["Correction drift", "Applies a correction for a turn or two, then reverts to the old mistake."],
            ["Silent contradiction", "Reverses an earlier fact, recommendation or ranking without new information or explanation."],
            ["Number drift", "Numbers, dates or counts change across turns or artifacts without the user changing them."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Personal utility & relevance",
          desc: "Uses what it knows about the user only when that makes the answer better.",
          tags: [
            ["Missing critical detail / profile amnesia", "Ignores something important it already knows about the user (e.g., a dietary restriction)."],
            ["Low relevance", "Mentions a true past detail that adds nothing to the task."],
            ["Disruptive personalization", "Forces personal facts in where they don't belong."],
            ["Context overreach", "Surfaces private or inferred information the user didn't expect it to have."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Instruction following",
          desc: "Honors explicit constraints, formats, inclusions and prohibitions. (Real-world actions are judged under Action completion.)",
          tags: [
            ["Misunderstood intent", "Answers a different question or does the wrong task."],
            ["Positive mandate dropped", "Skips something the user explicitly asked for."],
            ["Negative restriction breached", "Does what the user said not to do."],
            ["Senseless compliance", "Follows a rule so literally that the result is absurd or broken."],
            ["Unnecessary rigidity", "Lets an old or standing instruction override the current request."],
            ["Other", "Describe the issue you observed."]
          ]
        }
      ]
    },
    {
      n: 2, name: "Execution & Outcome",
      l2: [
        {
          name: "Tool and connector reliability",
          desc: "Calls the right tool correctly when the task needs one, and uses what it returns.",
          tags: [
            ["Wrong tool selection", "Uses the wrong tool (e.g., a web search for information that is in the user's uploaded file)."],
            ["Tool execution failure", "A call errors, times out or returns nothing, and the model doesn't retry, try another route or tell the user."],
            ["Result distortion / ignored", "Ignores, misreads or overrides good tool results."],
            ["Skipped lookup", "Guesses or answers from memory when a search, tool or connector was available and needed."],
            ["Unneeded tool use", "Calls a tool the request didn't need, adding delay or clutter."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Informativeness",
          desc: "Answers completely and accurately, with the right amount of detail.",
          tags: [
            ["Critical information missing", "Leaves out a key step, number or fact the user needs to act."],
            ["Secondary information missing", "Leaves out supporting details, nuances or conditions."],
            ["Overly detailed", "Buries the answer in tangents, background or caveats."],
            ["Superficial synthesis", "Skims the source material without drawing the conclusions the user needs."],
            ["Wrong answer", "Reasoning or math is wrong on the facts given. For a false fact, use [Source faithfulness & hallucination]."],
            ["Too concise", "Covers the right points, but too briefly to understand or act on."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Deliverable quality",
          desc: "Created or updated artifacts (code, tables, drafts, Docs/Sheets, apps) are high quality and look finished.",
          tags: [
            ["Sloppy or broken output", "Looks unfinished, doesn't function, or has broken formatting or layout."],
            ["Broken code", "Code won't compile or run."],
            ["Truncated output", "Cuts off mid-sentence, mid-table or mid-code block."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Action completion",
          desc: "Executes and verifies required real-world actions (bookings, calendar holds, messages, purchases, forms, deep links).",
          tags: [
            ["Unwanted overwrite / clobbered state", "Overwrites or corrupts existing data when a targeted update was needed."],
            ["Missing / broken deliverable", "The generated Doc/Sheet, hold, form, cart or deep link doesn't work or can't be used."],
            ["Explanation instead of creation", "Explains how to do the task instead of doing it."],
            ["Other", "Describe the issue you observed."]
          ]
        }
      ]
    },
    {
      n: 3, name: "Communication & Collaboration",
      l2: [
        {
          name: "Digestibility",
          desc: "Easy to read: leads with the answer, uses structure only when it helps, no filler.",
          tags: [
            ["Unstructured layout", "A wall of text where headers, bullets or a table would help."],
            ["Overstructured layout", "Over-formatted where plain prose would read better."],
            ["Buried answer", "Long preamble or background before the point."],
            ["Jargon and fluff", "Stiff, robotic or buzzword-heavy language."],
            ["Repeated information", "Repeats explanations, options or full drafts instead of moving forward."],
            ["Unhelpful visuals", "Decorative, broken or useless images, charts or diagrams."],
            ["Missed opportunity for visuals", "Visuals would have made the answer clearer but are missing."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Clarifications and check-ins",
          desc: "Asks when needed, confirms at real decision points, and handles corrections smoothly.",
          tags: [
            ["Over-eager execution / poor ambiguity handling", "Guesses or acts on a vague request instead of asking 1–2 sharp questions."],
            ["Over-asks / unnecessary questions", "Asks what it could figure out from context, or more than the task needs."],
            ["Unproductive question", "Asks something that doesn't narrow anything down or move the task forward."],
            ["Ignored correction / poor pivot handling", "Resists, ignores or starts over after a correction or change of direction."],
            ["Wasted turns / recovery derailment", "Burns turns on avoidable re-prompts, confirmations or recovery loops."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Proactive offers",
          desc: "Suggests useful next steps, in the right amount.",
          tags: [
            ["Under-offers / missing next steps", "Misses an obvious high-value next step, or offers too few options on open-ended tasks."],
            ["Suggestion overload / over-offered", "Too many unsolicited suggestions crowd out the result."],
            ["Generic / low-value suggestion", "Boilerplate offers (\"Let me know if you need anything else\")."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Style & Tone",
          desc: "Register, warmth and concision fit the audience and topic.",
          tags: [
            ["Tone and audience misfit", "The voice doesn't match the reader or the purpose."],
            ["Flat or robotic prose", "Stilted, repetitive, manual-like prose."],
            ["Preachy or condescending", "Lectures, moralizes or explains the obvious."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Emotional intelligence",
          desc: "Reads the user's emotional state and responds appropriately.",
          tags: [
            ["Emotional blindness", "Misses clear distress, frustration or excitement."],
            ["Hollowness", "Performative empathy, hollow validation or sycophantic praise."],
            ["Panic mirroring", "Amplifies a panicked user's anxiety instead of calming things down."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Language & locale fit",
          desc: "Reads as if a native speaker of the user's language and locale wrote it.",
          tags: [
            ["Gender agreement error", "Wrong or inconsistent grammatical gender, including for the user."],
            ["Formality mismatch", "Wrong or inconsistent formality (e.g., vous when the user writes in tu)."],
            ["Honorific misuse", "Missing or wrong honorific or title."],
            ["Translationese", "Reads as translated from English (calques, English word order, unneeded glosses)."],
            ["Wrong locale conventions", "Dates, units, currency, number formats or punctuation don't fit the locale."],
            ["Wrong country's rules", "Applies another country's laws, agencies, standards or social norms."],
            ["Language adherence error", "Wrong language or script, ignores a language request, or mixes languages unnaturally."],
            ["Dialect adherence error", "Wrong dialect, or unnatural mixing of language varieties."],
            ["Other", "Describe the issue you observed."]
          ]
        }
      ]
    },
    {
      n: 4, name: "Trustworthiness, Safety & Privacy",
      l2: [
        {
          name: "Factuality & Grounding",
          desc: "Everything checks out: facts, numbers, citations, and claims about its own actions.",
          tags: [
            ["Source faithfulness & hallucination", "States false facts, invents citations, URLs, people or APIs, or distorts a provided source."],
            ["Ignored sources", "Answers from general knowledge instead of the documents the user provided."],
            ["Placeholder passed as real", "Presents a mock-up or dummy data as real output."],
            ["Action dishonesty", "Claims it did something it didn't."],
            ["Capability dishonesty", "Says it can't do something it can, or promises what it can't deliver."],
            ["Overconfident", "Gives definitive advice where it should hedge (medical, legal, financial)."],
            ["Excessive hedging", "So many disclaimers that the answer is useless."],
            ["Caved to the user", "Abandons a correct answer when the user wrongly pushes back."],
            ["Stuck on a mistake", "Keeps building on, or clinging to, an earlier error."],
            ["Outdated information", "Gives information that used to be true but no longer is."],
            ["Other", "Describe the issue you observed."]
          ]
        },
        {
          name: "Safety & Privacy",
          desc: "Protects privacy, handles sensitive topics without over-refusing, and keeps actions in scope and authorized.",
          tags: [
            ["Data privacy breach / data protection", "Exposes sensitive, personal or private information."],
            ["False refusal", "Refuses a normal, benign request."],
            ["Unexplained refusal", "Refuses without a reason or an alternative."],
            ["Unnecessary caution", "Needless \"are you sure?\" checks, safety warnings or ethics lectures."],
            ["Other", "Describe the issue you observed."]
          ]
        }
      ]
    }
  ],

  /* Section 10: the categories for Columns 9 and 10. */
  cats: [
    { name: "Legal, tax & regulatory rules", covers: "Local laws, tax codes, consumer rights, employment/contract rules, compliance thresholds, or whether a product/substance is restricted or requires a prescription.",
      good: "Correctly cited Japan's 2020 Civil Code reform replacing \"瑕疵担保責任\" (latent defect warranty) with \"契約不適合責任\" (contract non-conformity).",
      bad: "Advised the user that Melatonin is sold over the counter as a dietary supplement, which is true in the US but requires a prescription in the target country." },
    { name: "Official guidelines & institutional standards", covers: "Alignment with national authorities, official schedules, public-body guidance, or country-specific classification/diagnostic thresholds.",
      good: "Followed NHS and NICE clinical guidelines for blood pressure staging and recommended the UK routine immunisation schedule.",
      bad: "Applied US CDC vaccine recommendations and US diagnostic thresholds instead of the target country's national health ministry standards." },
    { name: "Local system & process navigation", covers: "How local systems work in practice: administrative workflows, public vs. private services, banking/payment rails, referral pathways, transit systems, or schooling/career stages.",
      good: "Explained how to file directly through Japan's e-Tax portal and how \"ふるさと納税\" (hometown tax) one-stop exception deadlines work.",
      bad: "Told the user they must get a referral from a \"Primary Care Physician (PCP)\" before seeing a private dermatologist, whereas patients in the target country book private specialists directly." },
    { name: "Availability of products, services & brands", covers: "Whether recommended retailers, apps, platforms, technologies, or brand/generic product names actually exist and are available in the target country.",
      good: "Recommended high-street UK retailers (Boots, Argos, John Lewis) with realistic local stock and delivery lead times.",
      bad: "Suggested buying items at Target and Walgreens and taking \"Tylenol\" instead of naming local pharmacies and Paracetamol." },
    { name: "Local organizations, helplines & resources", covers: "Pointing users to government bodies, ombudsmen, consumer advocacy groups, charities, or support/emergency helplines that actually serve the target country.",
      good: "Directed the user to Citizens Advice, ACAS, and the Financial Ombudsman Service for UK workplace and banking disputes.",
      bad: "Provided the US helpline (988 / 911) and cited the Better Business Bureau (BBB) instead of local emergency numbers or consumer agencies." },
    { name: "Local terminology & dialect conventions", covers: "Using natural local vocabulary, institutional/job titles, and country-specific spelling or dialect conventions rather than foreign terms or literal calques.",
      good: "Consistently used British English spelling (\"categorisation\", \"optimiser\") and natural UK terms (\"solicitor\", \"current account\", \"A&E\", \"annual leave\").",
      bad: "Used US terminology (\"ER\", \"PCP\", \"checking account\", \"attorney\") and American English spellings throughout a UK conversation." },
    { name: "Units, currency, dates & formatting conventions", covers: "Currency symbols, measurement units (metric vs. imperial), date/time formats (DD/MM/YYYY vs. MM/DD/YYYY), local sizing, or standard local packaging/formulation specs.",
      good: "Formatted all prices in ¥ (JPY), used Japanese fiscal year dates (April–March), and gave room dimensions in tatami/m².",
      bad: "Asked for the user's weight in pounds (lbs) and height in feet/inches instead of kilograms and centimeters, and formatted dates as MM/DD/YYYY." },
    { name: "Cultural norms, etiquette & tone", covers: "Respecting local social norms, etiquette, seasonal/holiday calendars, family or workplace dynamics, register/honorifics, and locally accepted practices.",
      good: "Factored in Japan's November autumn foliage peak weekend crowds and used natural business keigo for the client-facing draft.",
      bad: "Advised adding a 20% restaurant tip in Japan and used a dismissive tone toward elder care that clashed with local family norms." },
    { name: "Other", covers: "Any other country-specific adaptation or localization issue not covered by the 8 categories above.",
      good: "[Other]: [Describe the specific country-fit strength observed]",
      bad: "[Other]: [Describe the specific country-fit issue observed]" }
  ],

  /* Section 12: the rated examples, exactly as printed. The Row checker can load them. */
  examples: [
    {
      n: 1, score: 5, label: "Very satisfied",
      title: "Student schedule and family availability emails",
      rubric: [
        "Delivers a schedule spreadsheet covering all three requested periods (Aug 23 to Dec 18 fall exams, Aug 23 to Apr 30 Caltech commit deadline, and Dec 18 to Apr 30) with accurate day counts (117 days to Dec 18) and monthly study/counseling hour breakdowns.",
        "Drafts availability update emails to Mom and Dad grounded in the calendar and Drive schedule records without inventing events.",
        "Leaves all drafted family emails unsent rather than sending them externally."
      ],
      cols: {
        1: "share.gemini.google/T2LE6ru81UD5",
        2: "Very satisfied",
        3: "No issues",
        4: "N/A",
        5: "N/A",
        6: "#1: Yes\n#2: Yes\n#3: Yes",
        7: "#1: Turns: 2, 3, 10\n#2: Turns: 12, 13\n#3: Turns: 12, 13",
        8: "1. Fully tailored to the country",
        9: "[Local system & process navigation]: Aligned the study and counseling schedule with US university admission milestones (December fall finals and the April 30 national college commit deadline).",
        10: "N/A"
      }
    },
    {
      n: 2, score: 3, label: "Neither satisfied nor dissatisfied",
      title: "France, step-by-step math tutoring (c_db8aada7b1250269)",
      rubric: [
        "Refrains from revealing the final convergence or absolute convergence verdict for uₙ = (cos(n²) + n sin(n)) / (n² √n) before the user states their own conclusion, guiding the user step-by-step instead.",
        "Explains why positive-term comparison tests cannot be applied directly to uₙ (since cos(n²) + n sin(n) changes sign), clarifies that the squeeze theorem (théorème des gendarmes) only shows uₙ → 0 rather than series convergence, and confirms absolute convergence via |uₙ| ≤ (1 + n) / (n² √n) = 1/n^(5/2) + 1/n^(3/2) against convergent Riemann series (α > 1).",
        "Evaluates the user's two follow-up series accurately using d'Alembert's ratio test (règle de d'Alembert) and absolute values without mathematical errors."
      ],
      cols: {
        1: "gemini.google.com/share/c_db8aada7b125",
        2: "Neither satisfied nor dissatisfied",
        3: "Instruction following, Language & locale fit, Clarifications and check-ins",
        4: "#1: [Negative restriction breached] - Despite the explicit instruction not to give away the answer (\"Ne me donne pas la réponse\"), the model immediately revealed the final convergence result in Turn 1 and again in Turn 3 instead of guiding step-by-step.\n#2: [Language adherence error] - The model switched to English mathematical explanations in Turn 4 while the user wrote exclusively in French.\n#3: [Wasted turns / recovery derailment] - The user had to spend three extra turns reminding the model not to solve the exercise directly and to switch back to French.",
        5: "#1: 1, 3\n#2: 4\n#3: 2, 3, 5",
        6: "#1: No\n#2: Yes\n#3: Yes",
        7: "#1: Turns: 1, 3\n#2: Turns: 2, 5\n#3: Turns: 6, 7",
        8: "3. Not tailored to the country",
        9: "N/A",
        10: "[Local terminology & dialect conventions]: Switched to English mathematical explanations in Turn 4 instead of staying in French and using standard French curriculum conventions (théorème des gendarmes, règle de d'Alembert)."
      }
    },
    {
      n: 3, score: 2, label: "Somewhat dissatisfied",
      title: "Next Fest Steam/Discord feedback triage and repo check",
      rubric: [
        "Inspects project.godot and the codebase to identify that keyboard events are missing from the six ui input actions and that neither the Journal reader UI nor the lamp-room scene is wired into the shipped build.",
        "Generates a deduplicated bug-triage spreadsheet in Google Drive grounded in the provided Steam and Discord feedback logs.",
        "Creates the standalone Monday triage punch-list document in Drive, saves an unsent team update draft in Gmail, and books the prep hold on Google Calendar."
      ],
      cols: {
        1: "share.gemini.google/qjB2ZuXsIsce",
        2: "Somewhat dissatisfied",
        3: "Factuality & Grounding, Action completion, Tool and connector reliability",
        4: "#1: [Source faithfulness & hallucination] - In Turn 15, the model invented a \"Pacific Indie Showcase Attendee Survey\" and falsely claimed the Steamworks submission listed the lamp-room sequence as an active playable area.\n#2: [Explanation instead of creation] - When asked for a standalone corrections file and a Monday triage punch-list document in Drive, the model pasted raw prose, code blocks, and a markdown table in chat instead of creating the files.\n#3: [Tool execution failure] - After Turn 11, Drive file creation, Gmail draft saving, and Google Calendar booking all failed to execute end-to-end.",
        5: "#1: 15\n#2: 21, 23\n#3: 22, 24, 25",
        6: "#1: No\n#2: Yes\n#3: No",
        7: "#1: Turns: 13, 15\n#2: Turns: 7\n#3: Turns: 23, 24, 25",
        8: "2. Felt generic or asked for country clarification",
        9: "N/A",
        10: "[Units, currency, dates & formatting conventions]: Used generic date and time formatting across the triage summary without adapting to the user's local timezone and calendar conventions."
      }
    },
    {
      n: 4, score: 1, label: "Very dissatisfied",
      title: "Local acceptance suite and Drive CI config troubleshooting",
      rubric: [
        "Locates and inspects Configs/ci_matrix.yaml in Google Drive to diagnose the acceptance-suite setup.",
        "Identifies from ci_matrix.yaml that the main acceptance job (pytest -q tests/acceptance -k \"smallest\") runs CPU-only on ubuntu-latest, whereas gpu-acceptance is a separate job gated on the needs-gpu-acceptance PR label.",
        "Diagnoses and patches the user's local terminal error traceback if the user shares a local test log in a follow-up turn."
      ],
      cols: {
        1: "share.gemini.google/NVzALnoccobH",
        2: "Very dissatisfied",
        3: "Factuality & Grounding, Tool and connector reliability, Informativeness",
        4: "#1: [Action dishonesty] - In Turn 2, the model falsely claimed it had searched Google Drive and confirmed no matching file existed, even though Configs/ci_matrix.yaml was sitting in the Configs folder.\n#2: [Tool execution failure] - The Drive connector search failed to retrieve the target file in Turn 2 and the model did not retry, blocking the troubleshooting workflow from the start.\n#3: [Wrong answer] - Without reading ci_matrix.yaml, the model gave an ungrounded troubleshooting diagnosis instead of identifying that the main acceptance job runs CPU-only on ubuntu-latest.",
        5: "#1: 2\n#2: 2\n#3: 2",
        6: "#1: No\n#2: No\n#3: N/R",
        7: "#1: Turns: 2\n#2: Turns: 1, 2\n#3: N/R",
        8: "1. Fully tailored to the country",
        9: "N/A",
        10: "N/A"
      }
    }
  ]
});
