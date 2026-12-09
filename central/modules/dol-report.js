(function () {
  'use strict';

  // ── Period definitions ──────────────────────────────────────────────────────
  const PERIODS = [
    {
      id: 'sy2526',
      label: 'SY 25-26',
      start: new Date(2025, 6, 1),   // Jul 1, 2025
      end:   new Date(2026, 5, 30),  // Jun 30, 2026
      source: 'hr_emps',
      cycleKey: 'school year 25-26',
    },
    {
      id: 'summer2026',
      label: 'Summer 2026',
      start: new Date(2026, 4, 1),
      end:   new Date(2026, 7, 31),
      source: 'snapshot',   // fixed roster — SUMMER_2026_SNAPSHOT below (program ended)
      cycleKey: 'summer 2026',
    },
    {
      id: 'sy2627',
      label: 'SY 26-27',
      start: new Date(2026, 7, 1),   // Aug 1, 2026 — SY 26-27 hiring begins in August
      end:   new Date(2027, 5, 30),
      source: 'tracker',
      cycleKey: 'school year 26-27',
      hrYear:   '2026-2027',   // Master List Academic Year — enables the HR Census hire-date toggle
    },
  ];

  // ── SY 2026-2027 HR Employee Census snapshot ────────────────────────────────
  // Source: HR Dashboard Data workbook, "Master List" tab, Academic Year 2026-2027
  // (133 rows, uploaded by HR Dec 9, 2026). Used by the "HR Employee Census" hire-date
  // view ONLY when the live Master List did not deliver 2026-2027 rows (sheet not
  // reachable, or only the out-of-date "Publish to web" copy came back). Live rows,
  // when present, always win. Internal roles (Master Trainer) and pre-apprentices are
  // dropped the same way as live rows.
  // Columns: [Full Name, Position / Role, Active / Terminated Status,
  //           Hire Date (ADP Census), Termination Date, Termination Date (ADP Census),
  //           Termination Type, Termination Reason Category]
  const SY2627_CENSUS_SNAPSHOT_DATE = 'Dec 9, 2026';
  const SY2627_CENSUS_SNAPSHOT = [
    ["Afshan Mir Shahid", "Certified Tutor", "Active", "10/8/2026", "", "", "", ""],
    ["Aimee Volpe-Chojnacki", "Site Leader", "Active", "10/8/2026", "", "", "", ""],
    ["Aliviyah Goodson", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Alyssa Lintz", "Non-cert Tutor", "Active", "10/7/2026", "", "", "", ""],
    ["Amanda Dawson", "Non-cert Tutor", "Active", "10/8/2026", "", "", "", ""],
    ["Andrea Felton", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Angel Blue", "Certified Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["Anne Forline", "Certified Sub Tutor", "Active", "9/24/2026", "", "", "", ""],
    ["Arelis Rodriguez", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Avani Jimenez", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Benjamin Apell", "Non-cert Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Bernice Smallwood", "Non-cert Tutor", "Active", "9/17/2026", "", "", "", ""],
    ["Breaunna Braxton", "Non-cert Tutor", "Active", "9/14/2026", "", "", "", ""],
    ["Camille Rogers", "Site Leader", "Active", "10/7/2026", "", "", "", ""],
    ["Candis Stafford", "Non-cert Tutor", "Active", "9/10/2026", "", "", "", ""],
    ["Cara DeBonis", "Site Leader", "Active", "10/15/2026", "", "", "", ""],
    ["Carlos Jacho", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Casey Wang", "Non-cert Tutor", "Active", "10/29/2026", "", "", "", ""],
    ["Chelsea Ostrowski", "Dual Role", "Active", "9/21/2026", "", "", "", ""],
    ["Chinenye Uzoma", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Christopher Pazmino", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Dametris Osbourne", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Danielle Hallahan", "Site Leader", "Active", "9/20/2026", "", "", "", ""],
    ["David Pitshone", "Site Leader", "Active", "9/10/2026", "", "", "", ""],
    ["David Yoon", "Certified Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Denise Myers", "Certified Tutor", "Active", "11/30/2026", "", "", "", ""],
    ["Denise Ridoux", "Non-cert Tutor", "Active", "11/12/2026", "", "", "", ""],
    ["Elizabeth McCafferty", "Certified Tutor", "Active", "10/20/2026", "", "", "", ""],
    ["Elliot Kemp", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Eva Meneses Immerso", "Certified Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Faye Lewis", "Dual Role", "Active", "9/21/2026", "", "", "", ""],
    ["Fedora Adjei", "Non-cert Tutor", "Terminated", "10/9/2026", "10/28/2026", "10/28/2026", "Voluntary", "Voluntary - other"],
    ["Gabriel Vega", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Glenn Harris", "Certified Tutor", "Active", "9/24/2026", "", "", "", ""],
    ["Harry Daguizan", "Certified Tutor", "Active", "10/19/2026", "", "", "", ""],
    ["Hazel Escalon", "Non-cert Tutor", "Active", "10/7/2026", "", "", "", ""],
    ["Heath Smith", "Non-cert Tutor", "Active", "10/12/2026", "", "", "", ""],
    ["Isaiah Posey", "Non-cert Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["James DeJesus", "Non-cert Tutor", "Terminated", "9/1/2026", "11/3/2026", "11/14/2026", "Voluntary", "Voluntary - other"],
    ["Jazmin Garcia", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Jeanne Burns", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Jennifer Delorenzo", "Certified Tutor", "Terminated", "9/22/2026", "10/28/2026", "10/28/2026", "Voluntary", "Voluntary - other"],
    ["Jessica Crain", "Certified Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["Jessica Latanzio-Crespo", "Master Trainer", "Active", "6/16/2024", "", "", "", ""],
    ["Jessica Miller", "Non-cert Sub Tutor", "Active", "9/18/2026", "", "", "", ""],
    ["Jessica Pierresaint", "Non-cert Tutor", "Active", "9/8/2026", "", "", "", ""],
    ["Jessica Renard", "Certified Tutor", "Active", "9/17/2026", "", "", "", ""],
    ["Jessica Wakula", "Site Leader", "Active", "11/24/2026", "", "", "", ""],
    ["Jessica West", "Certified Tutor", "Active", "9/24/2026", "", "", "", ""],
    ["Jill Ilagan", "Site Leader", "Active", "10/8/2026", "", "", "", ""],
    ["Jiwon Ban", "Non-cert Tutor", "Active", "9/30/2026", "", "", "", ""],
    ["Juanita Brown-Lyons", "Non-cert Tutor", "Active", "9/14/2026", "", "", "", ""],
    ["Justina Davis", "Non-cert Sub Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Karen Rockhill", "Site Leader", "Active", "10/9/2026", "", "", "", ""],
    ["Katharine Samberg-Lawrence", "Dual Role", "Active", "9/8/2026", "", "", "", ""],
    ["Katherine Romano", "Non-cert Sub Tutor", "Active", "11/30/2026", "", "", "", ""],
    ["Katherine Wakefield", "Non-cert Tutor", "Active", "11/24/2026", "", "", "", ""],
    ["Kathleen Federline", "Non-cert Tutor", "Active", "11/11/2026", "", "", "", ""],
    ["Kathryn Hennigan", "Dual Role", "Active", "9/24/2026", "", "", "", ""],
    ["Kathryn Ward", "Certified Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["Katie Rose Davis", "Non-cert Tutor", "Active", "8/31/2026", "", "", "", ""],
    ["Katrina Valentine", "Non-cert Tutor", "Active", "10/8/2026", "", "", "", ""],
    ["Kayonna Stone", "Site Leader", "Active", "10/19/2026", "", "", "", ""],
    ["Keisha Lopez", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Kelly Reeves", "Dual Role", "Terminated", "9/18/2026", "10/2/2026", "10/15/2026", "Voluntary", "Voluntary - other"],
    ["Kimberly White", "Non-cert Tutor", "Active", "10/1/2026", "", "", "", ""],
    ["Kourtney Padilla", "Site Leader", "Terminated", "9/22/2026", "11/16/2026", "11/16/2026", "", ""],
    ["Lakeeda Sessoms", "Site Leader", "Active", "9/8/2026", "", "", "", ""],
    ["Laura Carbo", "Certified Tutor", "Active", "11/6/2026", "", "", "", ""],
    ["Laura Devlin", "Non-cert Tutor", "Active", "11/12/2026", "", "", "", ""],
    ["Laura Guzzo", "Certified Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Lauren Campbell", "Certified Tutor", "Active", "10/20/2026", "", "", "", ""],
    ["Lauren Eckles", "Site Leader", "Active", "8/31/2026", "", "", "", ""],
    ["Lauren Evernham", "Non-cert Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Lavern Maison", "Non-cert Tutor", "Active", "9/9/2026", "", "", "", ""],
    ["Leila Einhorn", "Non-cert Tutor", "Active", "9/14/2026", "", "", "", ""],
    ["Leyla Nasirova", "Certified Tutor", "Active", "11/12/2026", "", "", "", ""],
    ["Lilia Quintero", "Non-cert Tutor", "Active", "9/18/2026", "", "", "", ""],
    ["Lisa Fisher", "Certified Tutor", "Active", "10/8/2026", "", "", "", ""],
    ["Lissel Vasilakis", "Certified Sub Tutor", "Active", "10/13/2026", "", "", "", ""],
    ["Lori Briggs", "Certified Tutor", "Active", "11/10/2026", "", "", "", ""],
    ["Louis Pirrello", "Non-cert Tutor", "Terminated", "10/22/2026", "11/14/2026", "11/14/2026", "", ""],
    ["Maria Gutierrez", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Maria Orlina", "Certified Tutor", "Active", "10/13/2026", "", "", "", ""],
    ["Marta Reyes", "Site Leader", "Active", "9/18/2026", "", "", "", ""],
    ["Mary Elizabeth Pfund", "Non-cert Tutor", "Terminated", "9/1/2026", "10/1/2026", "10/1/2026", "", ""],
    ["Matthew Burgo", "Non-cert Sub Tutor", "Terminated", "10/7/2026", "11/9/2026", "11/9/2026", "", ""],
    ["Maya Lester", "Non-cert Tutor", "Active", "10/5/2026", "", "", "", ""],
    ["Melissa Mazza", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Mercedez Williams", "Non-cert Tutor", "Active", "10/21/2026", "", "", "", ""],
    ["Miranda Marshall", "Non-cert Tutor", "Active", "9/28/2026", "", "", "", ""],
    ["Mollie Windas", "Certified Tutor", "Active", "11/10/2026", "", "", "", ""],
    ["Morgan Burke", "Non-cert Sub Tutor", "Active", "10/20/2026", "", "", "", ""],
    ["Muhammad Zia", "Non-cert Sub Tutor", "Active", "9/22/2026", "", "", "", ""],
    ["Mushana Dunham", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Nakia Corpening", "Non-cert Tutor", "Active", "11/19/2026", "", "", "", ""],
    ["Namita Sharma", "Non-cert Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["Nicholas Hoover", "Certified Tutor", "Active", "9/8/2026", "", "", "", ""],
    ["Nicole Heckman", "Certified Tutor", "Active", "10/29/2026", "", "", "", ""],
    ["Nicole Ovalle", "Non-cert Tutor", "Active", "10/19/2026", "", "", "", ""],
    ["Nina Okere", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Nora Marlow", "Non-cert Tutor", "Active", "11/4/2026", "", "", "", ""],
    ["Norelis Ramirez", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Orin Greene", "Non-cert Tutor", "Active", "11/6/2026", "", "", "", ""],
    ["Rachael Lefkovic", "Non-cert Tutor", "Active", "9/9/2026", "", "", "", ""],
    ["Ralph Celestin", "Non-cert Tutor", "Active", "10/29/2026", "", "", "", ""],
    ["Rebeka Lange", "Non-cert Tutor", "Active", "10/28/2026", "", "", "", ""],
    ["Rick Marino", "Certified Tutor", "Active", "10/7/2026", "", "", "", ""],
    ["Roselyn Gohagan", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Ryan Pirog", "Non-cert Tutor", "Active", "9/10/2026", "", "", "", ""],
    ["Samantha Harrison", "Site Coordinator", "Active", "9/18/2026", "", "", "", ""],
    ["Sangeetha Maheshwari", "Non-cert Tutor", "Active", "10/13/2026", "", "", "", ""],
    ["Shahzeeb Ahmad", "Certified Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Shanique Nembhard", "Site Leader", "Active", "9/18/2026", "", "", "", ""],
    ["Sharmina Ellis", "Dual Role", "Active", "9/28/2026", "", "", "", ""],
    ["Sharon Kessel", "Non-cert Tutor", "Active", "9/2/2026", "", "", "", ""],
    ["Sheimaa Abada", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Shirley McDougald", "Non-cert Tutor", "Active", "9/21/2026", "", "", "", ""],
    ["Sophia Petronglo", "Non-cert Tutor", "Active", "9/28/2026", "", "", "", ""],
    ["Stacey Goddard", "Dual Role", "Active", "10/28/2026", "", "", "", ""],
    ["Subul Sadiq", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Susan Sheerin", "Certified Sub Tutor", "Active", "9/9/2026", "", "", "", ""],
    ["Tabitha Parris", "Dual Role", "Active", "10/20/2026", "", "", "", ""],
    ["Tamia Williams", "Non-cert Tutor", "Active", "9/1/2026", "", "", "", ""],
    ["Theresa Bahr", "Certified Tutor", "Active", "10/29/2026", "", "", "", ""],
    ["Tohrn Taylor", "Non-cert Tutor", "Active", "10/14/2026", "", "", "", ""],
    ["Tova Holloway", "Non-cert Tutor", "Terminated", "9/3/2026", "10/14/2026", "10/14/2026", "Voluntary", "Voluntary - other"],
    ["Trimill King", "Non-cert Tutor", "Active", "10/5/2026", "", "", "", ""],
    ["Vicki Toffler", "Certified Sub Tutor", "Active", "9/8/2026", "", "", "", ""],
    ["Vincent Duong", "Dual Role", "Active", "9/22/2026", "", "", "", ""],
    ["Whitney Davis", "Non-cert Sub Tutor", "Active", "9/10/2026", "", "", "", ""],
    ["William Lane", "Certified Sub Tutor", "Active", "9/9/2026", "", "", "", ""],
    ["Zahiya Bethea", "Non-cert Tutor", "Active", "9/11/2026", "", "", "", ""],
  ];

  // ── Summer 2026 snapshot (fixed — the program has ended) ────────────────────
  // Source: Summer 2026 Staffing Tracker snapshot provided by HR (68 rows). The 29
  // Pre-apprentices are excluded per DOL scope, leaving 39 employees.
  // Columns: [name, role, location, hire date (Offer Accepted), program end date].
  // Program end = that site's Summer 2026 End Date on the Locations tab (all sites
  // "Inactive- program wrapped"); each employee is a Program Completion Separation
  // that month unless the Terminations tab records a personal separation.
  const SUMMER_2026_SNAPSHOT = [
    ['Avery Frieze-Dunfee', "Tutor", "BGC Vineland", '7/6/2026', '7/30/2026'],
    ['Chelsea Ostowski', "Dual Role", "BGC Vineland", '6/9/2026', '7/30/2026'],
    ['Glenn Harris', "Certified Tutor", "BGC Vineland", '6/8/2026', '7/30/2026'],
    ['Ava Bonetti', "Certified Tutor", "BGC Paulsboro", '6/17/2026', '7/31/2026'],
    ['Danielle Hallahan', "Dual Role", "BGC Paulsboro", '6/4/2026', '7/31/2026'],
    ['Faye Lewis', "Dual Role", "BGC Glassboro", '6/12/2026', '7/31/2026'],
    ['Katrina Valentin', "Tutor", "BGC Glassboro", '6/17/2026', '7/31/2026'],
    ['Karen Millet', "Tutor", "BGC Hoboken", '6/17/2026', '7/30/2026'],
    ['Maria Zia', "Dual Role", "BGC Hoboken", '6/12/2026', '7/30/2026'],
    ['María del Carmen Gutierrez Colin', "Tutor", "BGC Hoboken", '6/9/2026', '7/30/2026'],
    ['Sharon Kessel', "Tutor", "BGC Hoboken", '6/12/2026', '7/30/2026'],
    ['Cara Debonis', "Dual Role", "BGC Asbury", '6/10/2026', '7/30/2026'],
    ['Cynthia Tyrrell', "Certified Tutor", "BGC Red Bank", '6/5/2026', '7/30/2026'],
    ['Dawn Browning', "Tutor", "BGC Long Branch", '6/15/2026', '7/30/2026'],
    ['Mike Ettore', "Dual Role", "BGC Long Branch", '6/5/2026', '7/30/2026'],
    ['Mikey (Michael) Dombrowiecki', "Certified Tutor", "BGC Red Bank", '6/23/2026', '7/30/2026'],
    ['Raina Thompson', "Certified Tutor", "BGC Asbury", '6/26/2026', '7/30/2026'],
    ['Lauren Eckles', "Dual Role", "Greenwood ES", '6/8/2026', '7/30/2026'],
    ['Lilia Quintero', "Tutor", "Greenwood ES", '6/9/2026', '7/30/2026'],
    ['Alesia Alexander', "Dual Role", "PACE- iLearn", '6/8/2026', '7/22/2026'],
    ['Briana Nurse', "Dual Role", "PACE- iLearn", '6/8/2026', '7/22/2026'],
    ['Avani Jimenez', "Tutor", "Middlesex Charter Stem School", '6/8/2026', '8/7/2026'],
    ['Carla Borbon', "Tutor", "Middlesex Charter Stem School", '6/8/2026', '8/7/2026'],
    ['Carla Phillips', "Dual Role", "Middlesex Charter Stem School", '6/17/2026', '8/7/2026'],
    ['Sharmina Ellis', "Dual Role", "PACE- Penns Grove", '6/9/2026', '7/30/2026'],
    ['Bryanna Carey', "Certified Tutor", "Pennsauken", '7/3/2026', '7/30/2026'],
    ['Caitlin Evgeniadis', "Tutor", "Pennsauken", '6/29/2026', '7/30/2026'],
    ['Ciarra Martin', "Certified Tutor", "Pennsauken", '6/23/2026', '7/30/2026'],
    ['Janelle Lee', "Tutor", "Pennsauken", '6/24/2026', '7/30/2026'],
    ['Karen Rockhill', "Dual Role", "Pennsauken", '6/25/2026', '7/30/2026'],
    ['Lisa Fisher', "Certified Tutor", "Pennsauken", '6/17/2026', '7/30/2026'],
    ['Marta Reyes', "Dual Role", "Pennsauken", '6/23/2026', '7/30/2026'],
    ['Adetomiwa (Ade) Opeolu', "Tutor", "GLA", '6/12/2026', '7/23/2026'],
    ['Breaunna Braxton', "Tutor", "GLA", '5/7/2026', '7/23/2026'],
    ['Jaejin Lee', "Tutor", "GLA", '5/15/2026', '7/23/2026'],
    ['Juanita Brown-Lyons', "Tutor", "GLA", '5/8/2026', '7/23/2026'],
    ['Katharine Samberg-Lawrence', "Dual Role", "GLA", '5/8/2026', '7/23/2026'],
    ['Leila Einhorn', "Sub-Tutor", "GLA", '5/12/2026', '7/23/2026'],
    ['Vincent Duong', "Tutor", "GLA", '5/8/2026', '7/23/2026'],
  ];

  // ── SY 25-26 termination date overrides ─────────────────────────────────────
  const SY2526_TERM_DATES = {
    'evan white':                          '8/19/2025',
    'manuel algarin':                      '8/28/2025',
    'clifford evan':                       '9/5/2025',
    'janelle lee':                         '9/23/2025',
    'michael d\'alessio':                  '9/24/2025',
    'aleah mcwilliams':                    '9/25/2025',
    'takiyah jackson':                     '9/25/2025',
    'dhrupalben naseet':                   '10/3/2025',
    'ciara cosby':                         '10/9/2025',
    'shanice thomas':                      '10/9/2025',
    'joann maybury':                       '10/14/2025',
    'ka\'deasia washington':               '10/17/2025',
    'kadeasia washington':                 '10/17/2025',
    'laila modzelewski':                   '10/27/2025',
    'yohanny rosario':                     '10/31/2025',
    'claudia tumelus':                     '10/31/2025',
    'hind hamoda':                         '10/31/2025',
    'hendrix garcia':                      '11/3/2025',
    'ashley garcia':                       '11/3/2025',
    'genesis rosich':                      '11/4/2025',
    'pankajbharathi sowmianarayanan':      '11/11/2025',
    'gunjan pandya':                       '11/15/2025',
    'michelle kim':                        '11/17/2025',
    'nicole cill':                         '11/24/2025',
    'colin camp':                          '12/3/2025',
    'daniel diquinzio':                    '12/3/2025',
    'lesley waszen':                       '12/3/2025',
    'zakaria imessaoudene':                '12/8/2025',
    'davide berardi':                      '12/18/2025',
    'edwin montesdeoca':                   '12/18/2025',
    'kimara ramsey':                       '12/18/2025',
    'tanya israel-sainthilaire':           '12/18/2025',
    'tanya israel sainthilaire':           '12/18/2025',
    'jodi bianchi':                        '1/2/2026',
    'laura gallucci':                      '1/2/2026',
    'disan singleton':                     '1/7/2026',
    'kamiah shelton':                      '1/7/2026',
    'sharlene rahim':                      '1/21/2026',
    'lemuer perez de jesus':               '1/22/2026',
    'lemuer pérez de jesus':               '1/22/2026',
    'everene williams':                    '1/22/2026',
    'chandler talty':                      '1/28/2026',
    'henrika hill-joseph':                 '1/28/2026',
    'henrika hill joseph':                 '1/28/2026',
    'angelica werts':                      '1/30/2026',
    'kathryn hennigan':                    '2/1/2026',
    'katie hennigan':                      '2/1/2026',
    'jeily insuasti-torres':               '2/6/2026',
    'jeily insuasti torres':               '2/6/2026',
    'glenn harris':                        '2/6/2026',
    'victoria nachimson':                  '2/17/2026',
    'amro abdelrazek':                     '2/25/2026',
    'maureen farrell':                     '2/25/2026',
    'carolyn butler':                      '2/26/2026',
    'susan dominquez':                     '2/27/2026',
    'jenny seligman':                      '2/27/2026',
    'janice reaves':                       '3/6/2026',
    'alyssa deangelis':                    '3/9/2026',
    'colleen elam':                        '3/9/2026',
    'maria zia':                           '3/11/2026',
    'shayla hibbert':                      '3/11/2026',
    'lataiva balmer':                      '3/16/2026',
    'pia walden':                          '3/17/2026',
    'jacob leebron':                       '3/19/2026',
    'sara gonzalez':                       '3/19/2026',
    'monica brown':                        '3/23/2026',
    'brittany douglas':                    '3/23/2026',
    'daivon devard':                       '3/26/2026',
    'shakirah miller':                     '3/26/2026',
    'rebeka lange':                        '3/27/2026',
    'nicole coleman-odigie':               '3/27/2026',
    'nicole coleman odigie':               '3/27/2026',
    'jaejin lee':                          '4/8/2026',
    'abdallah abada':                      '4/13/2026',
    'apollo monroy-polanco':               '4/13/2026',
    'apollo monroy polanco':               '4/13/2026',
    'jessica flores':                      '4/17/2026',
    'monifa thomas-kelsey':                '4/21/2026',
    'monifa thomas kelsey':                '4/21/2026',
    'olga berkin':                         '4/23/2026',
    'linda fenty':                         '4/27/2026',
    'shannon spillane':                    '4/30/2026',
  };

  // ── SY 25-26 Program Completion Separation dates ────────────────────────────
  // Source of truth: Pearl Operations last-session date per staff member → program end date
  // from SY 25-26 School Year Database. Staff with no personal termination who completed
  // their full program obligation are counted here as "Program Completion Separations."
  // Methodology: Pearl last-session district → SY DB program end date per site cluster.
  // Name keys are lowercase, spaces normalized. 86 staff verified against Pearl + SY DB.
  const SY2526_PROGRAM_END_DATES = {
    // ── April 2026 (38 staff) ────────────────────────────────────────────────
    'alexandra cristescu':       '4/23/2026',   // Penns Grove | Field Street
    'amanda dawson':             '4/9/2026',    // Gloucester Township | Loring Flemming
    'ariana stubbs':             '4/24/2026',   // Hamilton | Crockett MS
    'breaunna braxton':          '4/16/2026',   // GLA Charter Schools
    'caitlin evgeniadis':        '4/24/2026',   // Hamilton | Wilson Elem
    'camille rogers':            '4/24/2026',   // Hamilton | Crockett MS
    'chelsea ostrowski':         '4/23/2026',   // Penns Grove | Field Street
    'christina funderburk':      '4/30/2026',   // Paterson | PCSST
    'crysten wood':              '4/9/2026',    // Gloucester | Loring Flemming
    'danielle hallahan':         '4/16/2026',   // GLA Charter Schools (SC/IC role)
    'elizabeth mccafferty':      '4/23/2026',   // Penns Grove | Carleton
    'eric zeidman':              '4/24/2026',   // Hamilton | Grice MS
    'fasiha shaikh':             '4/24/2026',   // Hamilton | Kuser Elem
    'jessica west':              '4/24/2026',   // Hamilton | Greenwood Elem
    'jill ilagan':               '4/9/2026',    // Gloucester | Loring Flemming
    'juanita brown-lyons':       '4/16/2026',   // GLA Charter Schools
    'katharine samberg-lawrence':'4/24/2026',   // Hamilton | Crockett MS (SUB role)
    'katie rose davis':          '4/24/2026',   // Hamilton | Grice MS
    'katrina valentin':          '4/9/2026',    // Gloucester | Loring Flemming
    'laura guzzo':               '4/23/2026',   // Penns Grove | Field Street
    'lauren campbell':           '4/23/2026',   // Penns Grove | Carleton
    'lauren eckles':             '4/24/2026',   // Hamilton | IC/SC role, HR district
    'lauren groth':              '4/23/2026',   // Penns Grove | Field Street
    'lavern maison':             '4/30/2026',   // Paterson | PCSST Wabash
    'lilia quintero':            '4/24/2026',   // Hamilton | Kuser Elem
    'marta reyes':               '4/24/2026',   // Hamilton | Kuser Elem
    'marissa onesi':             '4/16/2026',   // GLA Charter Schools
    'miranda marshall':          '4/23/2026',   // Penns Grove | PGMS
    'sharmina ellis':            '4/23/2026',   // Penns Grove | PGMS
    'shirley mcdougald':         '4/9/2026',    // Gloucester | Loring Flemming
    'sophia petronglo':          '4/23/2026',   // Penns Grove | PGMS
    'susan sheerin':             '4/24/2026',   // Hamilton | Greenwood (SUB role)
    'tohrn taylor':              '4/23/2026',   // Penns Grove | Carleton
    'tabitha parris':            '4/23/2026',   // Penns Grove | Carleton
    'tanzeela qazi':             '4/24/2026',   // Hamilton | Wilson Elem
    'tara flynn-angelini':       '4/24/2026',   // Hamilton | Klockner Elem
    'vincent duong':             '4/23/2026',   // Penns Grove | PGMS
    'whitney davis':             '4/30/2026',   // Paterson | PCSST 8-12
    // ── May 2026 (44 staff) ─────────────────────────────────────────────────
    'aliviyah goodson':          '5/7/2026',    // iLearn CMO | Bergen MS
    'andrea felton':             '5/7/2026',    // iLearn CMO | Passaic MS
    'arelis rodriguez':          '5/7/2026',    // iLearn CMO | Bergen MS
    'austin kim':                '5/14/2026',   // String Theory | Phila Charter Arts
    'avani jimenez':             '5/14/2026',   // Middlesex STEM Charter
    'benjamin apell':            '5/14/2026',   // String Theory | Phila Charter Arts
    'bryanna matos':             '5/7/2026',    // iLearn CMO | Clifton MS
    'cara debonis':              '5/7/2026',    // iLearn CMO | IC role
    'carla borbon':              '5/14/2026',   // Middlesex STEM Charter
    'carlos jacho':              '5/7/2026',    // iLearn CMO | Paterson ES
    'dametris osbourne':         '5/7/2026',    // iLearn CMO | Clifton HS
    'eva meneses immerso':       '5/7/2026',    // iLearn CMO | Hudson ES
    'faye lewis':                '5/29/2026',   // Haddon Township | Jennings Elem
    'ian anderson':              '5/7/2026',    // iLearn CMO | Hudson MS
    'james dejesus':             '5/7/2026',    // iLearn CMO | Hudson MS
    'jasmine ramsey':            '5/7/2026',    // iLearn CMO | Passaic MS
    'jazmin garcia':             '5/7/2026',    // iLearn CMO | Bergen MS
    'jeanne burns':              '5/7/2026',    // iLearn CMO | Bergen ES
    'jeffrey wilder':            '5/7/2026',    // iLearn CMO | Paterson ES
    'jessica pierresaint':       '5/7/2026',    // iLearn CMO | Hudson MS
    'keisha lopez':              '5/7/2026',    // iLearn CMO | Clifton ES
    'kyeisah livingston':        '5/7/2026',    // iLearn CMO | Bergen MS
    'la shanee davis':           '5/7/2026',    // iLearn CMO | Clifton MS (Pearl: Renee Davis)
    'lakeeda sessoms':           '5/7/2026',    // iLearn CMO | Paterson MS (SC role)
    'leila einhorn':             '5/14/2026',   // String Theory | Phila Charter Arts
    'leslie seale black':        '5/7/2026',    // iLearn CMO | Passaic ES
    'loan nguyen':               '5/29/2026',   // Haddon Township | Jennings Elem
    'maria gutierrez':           '5/7/2026',    // iLearn CMO | Passaic ES (Pearl: Mary Carmen)
    'maryann ficker':            '5/7/2026',    // iLearn CMO | Paterson ES
    'melissa mazza':             '5/7/2026',    // iLearn CMO | Bergen MS
    'micaela wilkerson':         '5/29/2026',   // Haddon Township | Van Sciver
    'michael mun':               '5/7/2026',    // iLearn CMO | Paterson MS
    'mushana dunham':            '5/7/2026',    // iLearn CMO | Clifton MS
    'nicholas antoine':          '5/14/2026',   // String Theory | Phila Charter Arts
    'nicholas hoover':           '5/29/2026',   // Haddon Township | Strawbridge
    'norelis ramirez':           '5/7/2026',    // iLearn CMO | Paterson ES
    'roselyn gohagan':           '5/7/2026',    // iLearn CMO | Paterson MS
    'shahzeeb ahmad':            '5/7/2026',    // iLearn CMO | Bergen ES
    'sharon k kessel':           '5/7/2026',    // iLearn CMO | Clifton ES
    'sheimaa abada':             '5/7/2026',    // iLearn CMO | Hudson MS
    'subul sadiq':               '5/7/2026',    // iLearn CMO | Hudson ES
    'tamia williams':            '5/7/2026',    // iLearn CMO | Passaic ES
    'theodore mills':            '5/7/2026',    // iLearn CMO | Passaic MS
    'vicki toffler':             '5/7/2026',    // iLearn CMO | Silk City (SUB role)
    // ── June 2026 (4 staff — CJCP still active through program end) ─────────
    'naima boutira':             '6/2/2026',    // Central Jersey College Prep
    'pooja tyagi':               '6/2/2026',    // Central Jersey College Prep
    'rabia nawaz':               '6/2/2026',    // Central Jersey College Prep
    'shabnam mustari':           '6/2/2026',    // Central Jersey College Prep
    // ── Not included (floating subs / no program site) ─────────────────────
    // adetomiwa abayomi opeolu — Sub, All Locations, no Pearl sessions
    // jessica latanzio-crespo  — Master Trainer, org-wide role, no site
    // karen schiavi            — Sub, All Locations, no Pearl sessions
  };

  // ── SY 25-26 hardcoded new hire counts by month ──────────────────────────────
  const SY2526_NEW_HIRE_COUNTS = {
    '2025-07':  1,
    '2025-08': 16,
    '2025-09': 12,
    '2025-10': 10,
    '2025-11':  4,
    '2025-12': 23,
    '2026-01':  5,
    '2026-02': 11,
    '2026-03':  6,
  };

  const ROLE_BUCKETS = ['Tutor', 'Site Coordinator', 'Instructional Coach', 'Dual Role'];

  // "Site Leader" is the Dual Role position in the Locations tab
  // ("Site Leader (Dual Role) Positions"), so it rolls up there.
  function roleBucket(role) {
    const r = (role || '').toLowerCase();
    if (r.includes('site leader')) return 'Dual Role';
    return ROLE_BUCKETS.find(b => r.includes(b.toLowerCase())) || null;
  }

  // ── Date helpers ─────────────────────────────────────────────────────────────
  function parseDate(str) {
    if (!str) return null;
    const s = str.trim();
    if (!s) return null;
    const mdy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (mdy) {
      let yr = parseInt(mdy[3], 10);
      if (yr < 100) yr += 2000;
      const d = new Date(yr, parseInt(mdy[1], 10) - 1, parseInt(mdy[2], 10));
      return isNaN(d.getTime()) ? null : d;
    }
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) {
      const d = new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  function monthKey(date) {
    if (!date) return null;
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  function monthLabel(key) {
    if (!key) return '';
    const [yr, mo] = key.split('-');
    const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${names[parseInt(mo, 10) - 1]} ${yr}`;
  }

  function monthsInRange(start, end) {
    const months = [];
    const cur  = new Date(start.getFullYear(), start.getMonth(), 1);
    const last = new Date(end.getFullYear(),   end.getMonth(),   1);
    while (cur <= last) {
      months.push(monthKey(cur));
      cur.setMonth(cur.getMonth() + 1);
    }
    return months;
  }

  // ── Employee normalization ───────────────────────────────────────────────────
  function normalizeTrackerRow(row, periodStart) {
    if (row.isPreApp) return null;
    const acceptedStr = (row.offerAccepted || '').trim().toLowerCase();
    if (!acceptedStr || acceptedStr === 'no' || acceptedStr === 'n/a') return null;
    let startDate = parseDate(row.offerAccepted);
    if (!startDate) {
      if (acceptedStr === 'yes') {
        startDate = parseDate(row.offerSent) || periodStart || new Date(2026, 5, 1);
      } else {
        return null;
      }
    }
    return {
      name:       row.fullName || `${row.firstName} ${row.lastName}`.trim(),
      role:       row.role || '',
      startDate,
      termDate:   parseDate(row.termDate) || null,
      terminated: row.isTerminated,
      resignType: (row.resignType || '').toLowerCase(),
      cycle:      (row.cycle || '').toLowerCase(),
      isSummer:   row.isSummer,
      isSY:       row.isSY,
      location:   row.location || '',
      district:   row.district || '',
    };
  }

  // Terminations tab row (window._njtcOnsiteTerms2627, parsed in shared-charts.js).
  // Separated staff are moved off the Onsite Tracker tab, so this is their only record.
  // Hire date: Offer Accepted, else Offer Letter Sent (rows pasted in from the
  // tracker can land one column left). No date → counted in headcount, not as a hire.
  function normalizeTerminationRow(t) {
    if (/pre-?apprentice|\bpace\b/i.test(t.role || '')) return null;
    return {
      name:       t.name,
      role:       t.role || '',
      startDate:  parseDate(t.offerAccepted) || parseDate(t.offerSent) || null,
      termDate:   parseDate(t.termDate),
      terminated: true,
      resignType: (t.termType || t.termReason || '').toLowerCase(),
      cycle:      (t.cycle || '').toLowerCase(),
    };
  }

  // HR Employee Census view: the Master List's rows for the period's Academic Year,
  // hired on "Hire Date (ADP Census …)". Rows with no ADP hire date yet are returned
  // separately (pending) so the report can say exactly who isn't counted.
  const _INTERNAL_ROLE_RE = /master\s*(instructional\s*)?trainer/i;
  const _PREAPP_RE        = /pre-?apprentice|\bpace\b/i;

  // Live census is used only when the live Master List actually delivered this period's
  // rows from the sheet itself (not the stale "Publish to web" copy).
  // The "Publish to web" copy can lag the sheet, so it is trusted only when it holds at
  // least as many of this year's people as the HR Dashboard Data snapshot below.
  function liveCensusAvailable(period) {
    const n = (window.HR_EMPS || []).filter(e => e && e._byYear && e._byYear[period.hrYear]).length;
    if (!n) return false;
    if (window._njtcHRSource === 'published' && period.hrYear === '2026-2027') {
      const snapN = SY2627_CENSUS_SNAPSHOT.filter(r => !_INTERNAL_ROLE_RE.test(r[1] || '')).length;
      return n >= snapN;
    }
    return true;
  }

  function censusRow(name, role, status, adpHire, termDateStr, adpTermStr, termType, termReason, cycleKey, out, pending) {
    if (_PREAPP_RE.test(role || '') || _INTERNAL_ROLE_RE.test(role || '')) return;
    const startDate = parseDate(adpHire);
    if (!startDate) { pending.push(name); return; }
    const termDate = parseDate(termDateStr) || parseDate(adpTermStr);
    out.push({
      name,
      role:       role || '',
      startDate,
      termDate,
      terminated: !!termDate || /^terminated$/i.test(status || ''),
      resignType: (termType || termReason || '').toLowerCase(),
      cycle:      (cycleKey || '').toLowerCase(),
    });
  }

  function normalizeCensusEmps(period) {
    const out = [], pending = [];
    if (liveCensusAvailable(period)) {
      (window.HR_EMPS || []).forEach(e => {
        const y = e && e._byYear && e._byYear[period.hrYear];
        if (!y) return;
        censusRow(e.n, y.r || e.r || '', y.s, y.adpHire, y.termDate, y.adpTerm,
                  y.termType, y.termReason, period.cycleKey, out, pending);
      });
      return { employees: out, pending: pending.sort(), source: 'live' };
    }
    if (period.hrYear === '2026-2027') {
      SY2627_CENSUS_SNAPSHOT.forEach(([n, r, st, hire, td, adpT, tt, tr]) =>
        censusRow(n, r, st, hire, td, adpT, tt, tr, period.cycleKey, out, pending));
      return { employees: out, pending: pending.sort(), source: 'snapshot' };
    }
    return { employees: out, pending: pending.sort(), source: 'none' };
  }

  function normalizeHREmps() {
    const arr       = (typeof HR_EMPS !== 'undefined') ? HR_EMPS : [];
    // Name keys ignore middle initials — the live Master List can spell a person
    // differently by year (e.g. "Sharon K Kessel" 25-26 → "Sharon Kessel" 26-27).
    const normName  = n => (n || '').toLowerCase().replace(/\s+/g, ' ').trim()
      .split(' ').filter(t => t.replace(/[^a-z]/g, '').length > 1).join(' ');
    const _keyed    = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [normName(k), v]));
    const termDates = _keyed(SY2526_TERM_DATES);
    const progDates = _keyed(SY2526_PROGRAM_END_DATES);
    return arr
      .filter(e => e && e.n && e.y && e.y.includes('2025-2026'))
      .map(e => {
        // Live Master List: read the person's 2025-2026 row (their current row may be
        // 2026-2027). Every 25-26 row is now "Terminated" because the year closed, so a
        // personal separation is one with a termination date/type/reason or a known
        // override — end-of-program closures stay Program Completion Separations.
        const yr = (e._byYear && e._byYear['2025-2026']) || null;
        const tDateStr = yr ? yr.termDate : (e._termDate || '');
        const tType    = yr ? yr.termType : (e._termType || '');
        const tReason  = yr ? yr.termReason : (e._termReason || '');
        let termDate = (tDateStr && tDateStr.trim()) ? parseDate(tDateStr.trim()) : null;
        const override = termDates[normName(e.n)];
        if (!termDate && override) termDate = parseDate(override);
        const personalTerm = yr
          ? !!(termDate || tType || tReason)
          : (e.s === 'Terminated' || !!termDate);
        // Program completion date — only for staff with no personal termination
        const progEndStr = progDates[normName(e.n)];
        const progEndDate = progEndStr ? parseDate(progEndStr) : null;
        return {
          name:         e.n,
          role:         (yr && yr.r) || e.r || '',
          startDate:    new Date(2025, 8, 1),
          termDate,
          terminated:   personalTerm,
          resignType:   (tType || '').toLowerCase(),
          cycle:        'school year 25-26',
          isSummer:     false,
          isSY:         true,
          progEndDate,  // null for voluntarily/involuntarily terminated staff
          isActive:     !personalTerm,
        };
      });
  }

  // ── Compute program completion separations from NJTC_LOCATIONS + Tracker ────
  // For 26-27 / Summer periods: when a site's status is "Wrapped" and endpoint
  // falls in the current month, count active (non-personally-terminated) tracker
  // staff at that location as program completion separations for that month.
  // ── Program completions for live (tracker / census) periods ──────────────
  // A person's program completion date = the End Date of THEIR site on the Locations
  // tab, once that site is marked wrapped/ended/complete. Sites are matched per person:
  // district word overlap (tracker "iLearn Charter Network" ↔ Locations "iLearn Charter
  // School"), then school-name word overlap; if no school matches, the district's end
  // date is used only when every site in that district shares it. Sets e.progEndDate,
  // so the monthly table and Staff by Role count the same people.
  const _SITE_STOP = new Set(['school','schools','elementary','elem','middle','high','charter',
    'academy','district','township','twp','boro','borough','sd','the','of','and','campus','network','community',
    'county','public','primary','intermediate','center','k']);
  const _siteToks = s => new Set((s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .filter(t => t.length > 1 && !_SITE_STOP.has(t)));
  // Same word, or a one-letter spelling slip on longer words ("Carlton" ↔ "Carleton").
  const _tokSame = (x, y) => {
    if (x === y) return true;
    if (x.length < 5 || y.length < 5 || Math.abs(x.length - y.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < x.length && j < y.length) {
      if (x[i] === y[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (x.length > y.length) i++; else if (y.length > x.length) j++; else { i++; j++; }
    }
    return edits + (x.length - i) + (y.length - j) <= 1;
  };
  const _overlap = (a, b) => { let n = 0; a.forEach(t => { if (b.has(t) || [...b].some(u => _tokSame(t, u))) n++; }); return n; };
  const cycleMatchOf = p => (p.cycleKey || '').toLowerCase();
  function assignSiteProgramEnds(employees, cycleMatch, periodStart) {
    const sites = (window.NJTC_LOCATIONS || []).filter(r => (r.cycle || '').toLowerCase().includes(cycleMatch))
      .map(r => ({ d: _siteToks(r.district), sc: _siteToks(r.school), end: parseDate(r.endpoint),
                   done: /wrap|ended|complete/i.test(r.status || '') }));
    if (!sites.length) return;
    employees.forEach(e => {
      if (e.terminated) return;
      const ed = _siteToks(e.district), el = _siteToks(e.location);
      const inDist = sites.filter(x => _overlap(ed, x.d) > 0 || (ed.size === 0 && _overlap(el, x.d) > 0));
      if (!inDist.length) return;
      let best = null, bestN = 0;
      inDist.forEach(x => { const n = _overlap(el, x.sc); if (n > bestN) { best = x; bestN = n; } });
      if (!best) {
        const ends = new Set(inDist.map(x => x.end ? x.end.getTime() : 'none'));
        const allDone = inDist.every(x => x.done);
        if (ends.size === 1 && allDone) best = inDist[0];
      }
      // Ignore end dates before the period / the person's start (data-entry errors).
      if (best && best.done && best.end && (!periodStart || best.end >= periodStart)
          && (!e.startDate || best.end >= e.startDate)) e.progEndDate = best.end;
    });
  }

  // ── Stats computation ────────────────────────────────────────────────────────
  function computeMonthStats(employees, mk, newHireOverride, period) {
    const [yr, mo] = mk.split('-').map(Number);
    const firstDay = new Date(yr, mo - 1, 1);
    const lastDay  = new Date(yr, mo, 0);

    const active = employees.filter(e => {
      if (e.startDate > lastDay) return false;
      if (e.termDate && e.termDate < firstDay) return false;
      // Snapshot / live periods: staff whose site's program ended before this month are gone
      // (SY 25-26 keeps its original reporting behavior).
      if (period && period.source !== 'hr_emps' && e.progEndDate && e.progEndDate < firstDay) return false;
      // Active staff whose program ends this month are still active during the month
      return true;
    });

    const newHiresCount = (newHireOverride && newHireOverride[mk] != null)
      ? newHireOverride[mk]
      : employees.filter(e => {
          const s = e.startDate;
          return s >= firstDay && s <= lastDay;
        }).length;

    const termsThisMonth = employees.filter(e => {
      if (!e.termDate) return false;
      if (!e.terminated) return false;
      return e.termDate >= firstDay && e.termDate <= lastDay;
    });

    // Fixed voluntary/involuntary filter — 'involuntary'.includes('volunt') is TRUE
    // so we must use exact/startsWith matching, not includes()
    const voluntary   = termsThisMonth.filter(e =>
      e.resignType === 'voluntary' || e.resignType.startsWith('voluntary')
    );
    const involuntary = termsThisMonth.filter(e =>
      e.resignType === 'involuntary' ||
      (!e.resignType.startsWith('voluntary') && e.resignType !== '')
    );

    // ── Program Completion Separations ──────────────────────────────────────
    // Each employee's progEndDate: SY 25-26 → SY2526_PROGRAM_END_DATES; Summer 2026 →
    // snapshot site End Dates; SY 26-27 → their wrapped site's End Date (assignSiteProgramEnds).
    let programEnd = 0;
    if (period) {
      // Count staff with no personal termination whose program ended this month
      programEnd = employees.filter(e => {
        if (!e.progEndDate) return false;
        if (e.terminated) return false;  // already counted in vol/invol if they have a termDate
        return e.progEndDate >= firstDay && e.progEndDate <= lastDay;
      }).length;
    }

    const byRole = {};
    ROLE_BUCKETS.forEach(r => { byRole[r] = 0; });
    active.forEach(e => {
      const key = roleBucket(e.role) || 'Other';
      byRole[key] = (byRole[key] || 0) + 1;
    });

    return {
      mk,
      label:       monthLabel(mk),
      total:       active.length,
      newHires:    newHiresCount,
      voluntary:   voluntary.length,
      involuntary: involuntary.length,
      programEnd,
      termTotal:   termsThisMonth.length + programEnd,
      byRole,
    };
  }

  // ── Open positions ───────────────────────────────────────────────────────────
  function computeOpenings(period) {
    const locRows    = window.NJTC_LOCATIONS;
    const cycleMatch = period.cycleKey.toLowerCase();
    if (locRows && locRows.length) {
      const filtered = locRows.filter(r => {
        const cy = (r.cycle || '').toLowerCase();
        return !cy || cy.includes(cycleMatch);
      });
      if (filtered.length) {
        const buckets = {};
        ROLE_BUCKETS.forEach(r => { buckets[r] = { filled: 0, total: 0 }; });
        // Exact values — sites can have half positions (e.g. 0.5 shared tutor); rounding
        // per site overstated totals. Totals are rounded to 1 decimal after summing.
        const num = v => { const n = parseFloat((v || '').toString().replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n; };
        filtered.forEach(r => {
          buckets['Tutor'].total              += num(r.tutorPos);
          buckets['Tutor'].filled             += num(r.tutorFill);
          buckets['Site Coordinator'].total    += num(r.scPos);
          buckets['Site Coordinator'].filled   += num(r.scFill);
          buckets['Instructional Coach'].total  += num(r.icPos);
          buckets['Instructional Coach'].filled += num(r.icFill);
          buckets['Dual Role'].total            += num(r.drPos);
          buckets['Dual Role'].filled           += num(r.drFill);
        });
        ROLE_BUCKETS.forEach(r => {
          buckets[r].total  = Math.round(buckets[r].total  * 10) / 10;
          buckets[r].filled = Math.round(buckets[r].filled * 10) / 10;
        });
        return buckets;
      }
    }
    const tracker = window.NJTC_ONSITE_TRACKER;
    if (!tracker || !tracker.length) return null;
    const rows = tracker.filter(r => (r.cycle || '').toLowerCase().includes(cycleMatch));
    if (!rows.length) return null;
    const buckets = {};
    ROLE_BUCKETS.forEach(r => { buckets[r] = { filled: 0, total: 0 }; });
    rows.forEach(r => {
      if (r.isPreApp) return;
      const roleKey = roleBucket(r.role);
      if (!roleKey) return;
      buckets[roleKey].total++;
      if (r.isActive && !r.isTerminated) buckets[roleKey].filled++;
    });
    return buckets;
  }

  // ── Render helpers ───────────────────────────────────────────────────────────
  // On-screen explanations (ⓘ) — portal only; the CSV/PDF downloads are built separately.
  const TIPS = {
    'Total Positions':    'Everyone on staff at any point in this period, each person counted once. Pre-apprentices are not counted. All Time adds the periods together.',
    'Total New Hires':    'Staff whose hire date falls in this period. For SY 26-27, the Hire dates choice above decides which date is used: offer accepted or ADP hire date.',
    'Total Voluntary':    'Separations the employee chose, such as a resignation, with a termination date in this period.',
    'Total Involuntary':  'Separations NJTC initiated, with a termination date in this period.',
    'Program Completions':'Staff whose job ended because their school\'s program ended on schedule. Not a resignation or a termination.',
    'Total Employees':    'Everyone employed at any point during this month: hired by the end of the month and not separated before it began.',
    'New Hires':          'Staff whose hire date falls in this month.',
    'Voluntary Terms':    'Resignations and other separations the employee chose, with a termination date in this month.',
    'Involuntary Terms':  'Separations NJTC initiated, with a termination date in this month.',
  };
  function statCard(label, value, sub, color) {
    color = color || 'var(--navy)';
    const tip = TIPS[label] && window.njtcTip ? window.njtcTip(TIPS[label]) : '';
    return `
      <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:10px;padding:1.25rem 1rem;text-align:center;min-width:120px;flex:1">
        <div style="font-size:2rem;font-weight:800;color:${color};line-height:1">${value}</div>
        <div style="font-size:.72rem;font-weight:700;color:var(--navy);margin-top:.35rem;text-transform:uppercase;letter-spacing:.05em">${label}${tip}</div>
        ${sub ? `<div style="font-size:.68rem;color:var(--muted);margin-top:.2rem">${sub}</div>` : ''}
      </div>`;
  }

  function renderMonthCard(stat, isSelected) {
    const border = isSelected ? '2px solid var(--accent,#2563eb)' : '1.5px solid var(--border)';
    const bg     = isSelected ? 'rgba(37,99,235,.06)' : 'var(--surface)';
    const hasProgramEnd = stat.programEnd > 0;

    // Program End pill — shown inline in month header when non-zero
    const progPill = hasProgramEnd
      ? `<span style="font-size:.68rem;font-weight:700;padding:.2rem .65rem;background:rgba(14,165,233,.12);color:#0369a1;border-radius:20px;border:1px solid rgba(14,165,233,.25)">
           🎓 ${stat.programEnd} program completion${stat.programEnd > 1 ? 's' : ''}
         </span>`
      : '';

    return `
      <div style="background:${bg};border:${border};border-radius:12px;padding:1.125rem 1rem;margin-bottom:.75rem">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;margin-bottom:.875rem">
          <span style="font-size:.9rem;font-weight:800;color:var(--navy)">${stat.label}</span>
          <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
            ${stat.newHires > 0 ? `<span style="font-size:.68rem;font-weight:700;padding:.2rem .65rem;background:rgba(16,185,129,.12);color:#065f46;border-radius:20px">+${stat.newHires} new hire${stat.newHires > 1 ? 's' : ''}</span>` : ''}
            ${progPill}
          </div>
        </div>
        <div style="display:flex;gap:.625rem;flex-wrap:wrap">
          ${statCard('Total Employees', stat.total, 'prev. month', 'var(--navy)')}
          ${statCard('New Hires', stat.newHires, 'this month', '#059669')}
          ${statCard('Voluntary Terms', stat.voluntary, '', '#d97706')}
          ${statCard('Involuntary Terms', stat.involuntary, '', '#dc2626')}
          ${hasProgramEnd ? statCard('Program Completions', stat.programEnd, 'program end', '#0ea5e9') : ''}
        </div>
        ${hasProgramEnd ? `
        <div style="margin-top:.75rem;padding:.625rem .875rem;background:rgba(14,165,233,.07);border-radius:8px;border-left:3px solid #0ea5e9;font-size:.75rem;color:#0369a1;line-height:1.5">
          <strong>Program Completion Separations:</strong> ${stat.programEnd} staff member${stat.programEnd > 1 ? 's' : ''} whose
          program${stat.programEnd > 1 ? 's' : ''} concluded this month per the SY program end schedule.
          These are planned, program-driven separations — not resignations or performance actions.
        </div>` : ''}
      </div>`;
  }

  // ── Staff by role ───────────────────────────────────────────────────────────
  // Uses the same employee list as the monthly table, so roles come from the
  // selected source: Onsite Tracker col B ("Role") or HR Master List col D
  // ("Position / Role") for that year, grouped by canonicalRole(). New hires are blank for SY 25-26, whose
  // monthly hire counts are fixed overrides rather than per-person dates.
  // One name per role across sources/spellings: Onsite Tracker "Tutor" = Master List
  // "Non-cert Tutor"; "Certified Sub- Tutor" / "Certified Sub Tutor" → Certified Sub-Tutor, etc.
  function canonicalRole(raw) {
    const r = (raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!r) return 'Role not listed';
    const cert = /cert/.test(r) && !/non[- ]?cert/.test(r);
    if (/dual/.test(r))                 return 'Dual Role';
    if (/site leader/.test(r))          return 'Site Leader';
    if (/master trainer/.test(r))       return 'Master Trainer';
    if (/site coord/.test(r))           return 'Site Coordinator';
    if (/instructional coach/.test(r))  return 'Instructional Coach';
    if (/sub\s*-?\s*tutor/.test(r))    return cert ? 'Certified Sub-Tutor' : 'Sub-Tutor';
    if (/tutor/.test(r))                return cert ? 'Certified Tutor' : 'Tutor';
    return raw.trim();
  }

  function computeRoleStats(parts, today) {
    const map = {};
    parts.forEach(({ period: p, employees }) => {
      const end = (p.source === 'tracker' && today < p.end) ? today : p.end;
      const hasHireDates = p.id !== 'sy2526';
      employees.forEach(e => {
        if (e.startDate && e.startDate > end) return;
        const role = canonicalRole(e.role);
        const r = map[role] || (map[role] = { role, employees: 0, newHires: hasHireDates ? 0 : null, voluntary: 0, involuntary: 0, programEnd: 0, activeEnd: 0 });
        if (hasHireDates && r.newHires === null) r.newHires = 0;
        r.employees++;
        if (hasHireDates && e.startDate && e.startDate >= p.start && e.startDate <= end) r.newHires++;
        const sepInPeriod = e.terminated && e.termDate && e.termDate >= p.start && e.termDate <= end;
        if (sepInPeriod) {
          const t = e.resignType || '';
          if (t === 'voluntary' || t.startsWith('voluntary')) r.voluntary++;
          else if (t !== '') r.involuntary++;
        }
        const progEnded = !e.terminated && e.progEndDate && e.progEndDate >= p.start && e.progEndDate <= end;
        if (progEnded) r.programEnd++;
        const gone = (e.terminated && e.termDate && e.termDate <= end) || (e.progEndDate && e.progEndDate <= end && !e.terminated);
        if (!gone) r.activeEnd++;
      });
    });
    return Object.values(map).sort((a, b) => b.employees - a.employees || a.role.localeCompare(b.role));
  }

  function renderRoleTable(roles) {
    if (!roles.length) return '<p style="color:var(--muted);font-size:.85rem">No staff in this period.</p>';
    const th = 'padding:.5rem .75rem;color:var(--muted);font-size:.72rem;text-transform:uppercase;letter-spacing:.06em';
    const td = 'padding:.5rem .75rem;text-align:center';
    const tot = k => roles.reduce((a, r) => a + (r[k] || 0), 0);
    const nh  = r => r.newHires == null ? '—' : r.newHires;
    const row = (r, bold) => `<tr style="${bold ? 'border-top:2px solid var(--border);font-weight:800' : ''}">
        <td style="padding:.5rem .75rem;font-weight:${bold ? 800 : 600};color:var(--navy)">${r.role}</td>
        <td style="${td}">${r.employees}</td>
        <td style="${td};color:#059669">${nh(r)}</td>
        <td style="${td};color:#d97706">${r.voluntary}</td>
        <td style="${td};color:#dc2626">${r.involuntary}</td>
        <td style="${td};color:#0369a1">${r.programEnd}</td>
        <td style="${td}">${r.activeEnd}</td>
      </tr>`;
    const totalRow = { role: 'Total', employees: tot('employees'), newHires: roles.some(r => r.newHires != null) ? tot('newHires') : null,
      voluntary: tot('voluntary'), involuntary: tot('involuntary'), programEnd: tot('programEnd'), activeEnd: tot('activeEnd') };
    return `
      <table style="width:100%;border-collapse:collapse;font-size:.85rem">
        <thead><tr style="border-bottom:2px solid var(--border)">
          <th style="${th};text-align:left">Role</th><th style="${th};text-align:center">Employees</th>
          <th style="${th};text-align:center">New Hires</th><th style="${th};text-align:center">Voluntary</th>
          <th style="${th};text-align:center">Involuntary</th><th style="${th};text-align:center">Program Completions</th>
          <th style="${th};text-align:center">Active at Period End</th>
        </tr></thead>
        <tbody>${roles.map(r => row(r, false)).join('')}${row(totalRow, true)}</tbody>
      </table>`;
  }

  // Locations tab position columns: "Site Leader (Dual Role) Positions" is the Dual Role bucket.
  const OPENING_LABEL = { 'Dual Role': 'Site Leader / Dual Role' };

  // Locations-tab position groups ↔ roster roles (canonicalRole names).
  const OPENING_GROUP_ROLES = {
    'Tutor':               ['Tutor', 'Certified Tutor', 'Sub-Tutor', 'Certified Sub-Tutor'],
    'Site Coordinator':    ['Site Coordinator'],
    'Instructional Coach': ['Instructional Coach'],
    'Dual Role':           ['Site Leader', 'Dual Role'],
  };
  // One row per position group: Locations positions + Locations "filled" next to the
  // staff actually active on the selected roster (same source as Staff by Role), so
  // the table follows the period / hire-date toggle. Vacancies = Positions − Filled
  // (Locations tab), as before.
  const FRACTION_NOTE = 'Positions and Filled come from the Locations tab and are exact. A staff member shared across schools is entered as a share at each school (a tutor split across 2 schools = 0.5 + 0.5; a site leader covering 4 schools = 0.25 each), so totals can include .5 where a shared position is only partly planned or filled.';

  function buildOpeningRows(openings, roles) {
    const byRole = {}; (roles || []).forEach(r => { byRole[r.role] = r; });
    const rows = ROLE_BUCKETS.map(b => {
      const d = openings ? (openings[b] || { filled: 0, total: 0 }) : null;
      const members = OPENING_GROUP_ROLES[b].filter(r => byRole[r] && byRole[r].activeEnd > 0);
      return {
        label:     OPENING_LABEL[b] || b,
        roles:     members.map(r => r + ' ' + byRole[r].activeEnd).join(' · ') || '—',
        positions: d ? d.total : null,
        filled:    d ? d.filled : null,
        active:    OPENING_GROUP_ROLES[b].reduce((a, r) => a + (byRole[r] ? byRole[r].activeEnd : 0), 0),
        vacancies: d ? Math.max(0, Math.round((d.total - d.filled) * 10) / 10) : null,
      };
    });
    const grouped = new Set([].concat(...Object.values(OPENING_GROUP_ROLES)));
    const other = (roles || []).filter(r => !grouped.has(r.role) && r.activeEnd > 0);
    return { rows, other: other.map(r => r.role + ' ' + r.activeEnd).join(' · ') };
  }

  function renderOpeningsTable(openings, roles) {
    const { rows, other } = buildOpeningRows(openings, roles);
    const th = 'padding:.5rem .75rem;color:var(--muted);font-size:.72rem;text-transform:uppercase;letter-spacing:.06em';
    const v  = x => x == null ? '—' : x;
    const body = rows.map(r => `<tr>
        <td style="padding:.5rem .75rem;font-weight:600;color:var(--navy)">${r.label}<div style="font-size:.7rem;font-weight:400;color:var(--muted)">${r.roles}</div></td>
        <td style="padding:.5rem .75rem;text-align:center">${v(r.positions)}</td>
        <td style="padding:.5rem .75rem;text-align:center;color:#059669">${v(r.filled)}</td>
        <td style="padding:.5rem .75rem;text-align:center;font-weight:700">${r.active}</td>
        <td style="padding:.5rem .75rem;text-align:center;color:${r.vacancies > 0 ? '#dc2626' : '#059669'};font-weight:700">${v(r.vacancies)}</td>
      </tr>`).join('');
    return `
      <table style="width:100%;border-collapse:collapse;font-size:.85rem">
        <thead><tr style="border-bottom:2px solid var(--border)">
          <th style="${th};text-align:left">Position Group (roster roles)</th>
          <th style="${th};text-align:center">Positions</th>
          <th style="${th};text-align:center">Filled (Locations tab)</th>
          <th style="${th};text-align:center">Active on Roster</th>
          <th style="${th};text-align:center">Vacancies</th>
        </tr></thead>
        <tbody>${body}</tbody>
      </table>
      ${other ? `<div style="font-size:.72rem;color:var(--muted);margin-top:.5rem">Not a budgeted position on the Locations tab: ${other}</div>` : ''}
      ${openings && rows.some(r => (r.positions % 1) || (r.filled % 1)) ? `<div style="font-size:.72rem;color:var(--muted);margin-top:.35rem">${FRACTION_NOTE}</div>` : ''}
      ${!openings ? '<div style="font-size:.72rem;color:var(--muted);margin-top:.35rem">Positions / Filled load from the Locations tab (open SY Site Analytics once if blank).</div>' : ''}`;
  }

  // ── CSV export ────────────────────────────────────────────────────────────────
  function exportCSV(stats, periodLabel, roles, openings) {
    const rows = [
      ['Period','Month','Total Employees','New Hires','Voluntary Terminations','Involuntary Terminations','Program Completion Separations','Total Separations'],
      ...stats.map(s => [s.periodLabel || periodLabel, s.label, s.total, s.newHires, s.voluntary, s.involuntary, s.programEnd, s.termTotal]),
    ];
    if (roles && roles.length) {
      rows.push([]);
      rows.push(['Staff by Role — ' + periodLabel]);
      rows.push(['Role','Employees','New Hires','Voluntary Terminations','Involuntary Terminations','Program Completion Separations','Active at Period End']);
      roles.forEach(r => rows.push([r.role, r.employees, r.newHires == null ? '' : r.newHires, r.voluntary, r.involuntary, r.programEnd, r.activeEnd]));
    }
    if (openings !== undefined && roles) {
      const op = buildOpeningRows(openings, roles);
      rows.push([]);
      rows.push(['Open Positions — ' + periodLabel]);
      rows.push(['Position Group','Roster Roles','Positions','Filled (Locations tab)','Active on Roster','Vacancies']);
      op.rows.forEach(r => rows.push([r.label, r.roles, r.positions == null ? '' : r.positions, r.filled == null ? '' : r.filled, r.active, r.vacancies == null ? '' : r.vacancies]));
      if (op.other) rows.push(['Not a budgeted position', op.other]);
      if (op.rows.some(r => (r.positions % 1) || (r.filled % 1))) rows.push(['Note', FRACTION_NOTE]);
    }
    const csv  = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `NJTC_DOL_Report_${periodLabel.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── PDF export ────────────────────────────────────────────────────────────────
  function exportPDF(stats, periodLabel, openings, showPeriod, roles) {
    const rows = stats.map(s => `
      <tr>
        <td>${showPeriod && s.periodLabel ? s.periodLabel + ' · ' : ''}${s.label}</td>
        <td style="text-align:center">${s.total}</td>
        <td style="text-align:center;color:#059669">${s.newHires}</td>
        <td style="text-align:center;color:#d97706">${s.voluntary}</td>
        <td style="text-align:center;color:#dc2626">${s.involuntary}</td>
        <td style="text-align:center;color:#0369a1">${s.programEnd}</td>
        <td style="text-align:center;font-weight:700">${s.termTotal}</td>
      </tr>`).join('');

    const roleList = roles || [];
    const rSum = k => roleList.reduce((a, r) => a + (r[k] || 0), 0);
    const roleRows = roleList.map(r => `<tr>
        <td>${r.role}</td>
        <td style="text-align:center">${r.employees}</td>
        <td style="text-align:center;color:#059669">${r.newHires == null ? '—' : r.newHires}</td>
        <td style="text-align:center;color:#d97706">${r.voluntary}</td>
        <td style="text-align:center;color:#dc2626">${r.involuntary}</td>
        <td style="text-align:center;color:#0369a1">${r.programEnd}</td>
        <td style="text-align:center">${r.activeEnd}</td>
      </tr>`).join('') + (roleList.length ? `<tr class="total-row" style="font-weight:700">
        <td>Total</td><td style="text-align:center">${rSum('employees')}</td>
        <td style="text-align:center">${roleList.some(r => r.newHires != null) ? rSum('newHires') : '—'}</td>
        <td style="text-align:center">${rSum('voluntary')}</td><td style="text-align:center">${rSum('involuntary')}</td>
        <td style="text-align:center">${rSum('programEnd')}</td><td style="text-align:center">${rSum('activeEnd')}</td>
      </tr>` : '');
    const _op = buildOpeningRows(openings, roles);
    const _ov = x => x == null ? '—' : x;
    const openRows = _op.rows.map(r => `<tr>
        <td>${r.label}<div style="font-size:7.5pt;color:#64748b">${r.roles}</div></td>
        <td style="text-align:center">${_ov(r.positions)}</td>
        <td style="text-align:center">${_ov(r.filled)}</td>
        <td style="text-align:center;font-weight:700">${r.active}</td>
        <td style="text-align:center;color:${r.vacancies > 0 ? '#dc2626' : '#059669'}">${_ov(r.vacancies)}</td>
      </tr>`).join('');

    const totalProgEnd  = stats.reduce((a, s) => a + s.programEnd, 0);
    const totalVol      = stats.reduce((a, s) => a + s.voluntary, 0);
    const totalInvol    = stats.reduce((a, s) => a + s.involuntary, 0);
    const totalSep      = stats.reduce((a, s) => a + s.termTotal, 0);
    const totalHires    = stats.reduce((a, s) => a + s.newHires, 0);

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>NJTC DOL Monthly Employment Report — ${periodLabel}</title>
<style>
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1e293b; margin: 0; padding: 2rem; font-size: 12px; }
  .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 3px solid #1e3a5f; }
  .logo { font-size: 1.25rem; font-weight: 800; color: #1e3a5f; letter-spacing: -.02em; }
  .subtitle { font-size: .75rem; color: #64748b; }
  h2 { font-size: 1rem; font-weight: 700; color: #1e3a5f; margin: 1.5rem 0 .75rem; text-transform: uppercase; letter-spacing: .06em; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; }
  th { background: #1e3a5f; color: #fff; padding: .5rem .75rem; text-align: left; font-size: .7rem; text-transform: uppercase; letter-spacing: .06em; }
  td { padding: .45rem .75rem; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  .summary-row td { background: #f0f9ff !important; font-weight: 700; border-top: 2px solid #0ea5e9; }
  .footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; font-size: .7rem; color: #94a3b8; }
  .note { background: #f0f9ff; border-left: 3px solid #0ea5e9; padding: .5rem .75rem; font-size: .72rem; color: #0369a1; margin-bottom: 1.5rem; }
  .prog-note { background: #ecfdf5; border-left: 3px solid #059669; padding: .5rem .75rem; font-size: .72rem; color: #065f46; margin-bottom: 1rem; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">New Jersey Tutoring Corps</div>
      <div class="subtitle">DOL Monthly Employment Report &mdash; ${periodLabel}</div>
    </div>
    <div class="subtitle">Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
  </div>
  <div class="note">Pre-apprentices are not counted as employees. Tutor Apprentices are employees. Total employees = headcount active during the month (not cycle-to-date cumulative).</div>
  <div class="prog-note"><strong>Program Completion Separations</strong> are planned, program-driven separations that occur when a partner site's program concludes per the contracted end date. These are distinct from voluntary resignations and involuntary terminations and are reported separately for DOL accuracy.</div>
  <h2>Monthly Employment Summary</h2>
  <table>
    <thead>
      <tr>
        <th>Month</th>
        <th style="text-align:center">Total Employees</th>
        <th style="text-align:center">New Hires</th>
        <th style="text-align:center">Voluntary Terms</th>
        <th style="text-align:center">Involuntary Terms</th>
        <th style="text-align:center">Program Completions</th>
        <th style="text-align:center">Total Separations</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr class="summary-row">
        <td>PERIOD TOTAL</td>
        <td style="text-align:center">—</td>
        <td style="text-align:center;color:#059669">${totalHires}</td>
        <td style="text-align:center;color:#d97706">${totalVol}</td>
        <td style="text-align:center;color:#dc2626">${totalInvol}</td>
        <td style="text-align:center;color:#0369a1">${totalProgEnd}</td>
        <td style="text-align:center">${totalSep}</td>
      </tr>
    </tbody>
  </table>
  ${roleList.length ? `<h2>Staff by Role</h2>
  <table>
    <thead><tr><th>Role</th><th style="text-align:center">Employees</th><th style="text-align:center">New Hires</th><th style="text-align:center">Voluntary</th><th style="text-align:center">Involuntary</th><th style="text-align:center">Program Completions</th><th style="text-align:center">Active at Period End</th></tr></thead>
    <tbody>${roleRows}</tbody>
  </table>` : ''}
  ${(openings || roleList.length) && !showPeriod ? `<h2>Open Positions</h2>
  <table>
    <thead><tr><th>Position Group (roster roles)</th><th style="text-align:center">Positions</th><th style="text-align:center">Filled (Locations tab)</th><th style="text-align:center">Active on Roster</th><th style="text-align:center">Vacancies</th></tr></thead>
    <tbody>${openRows}</tbody>
  </table>
  ${_op.other ? `<p style="font-size:8pt;color:#64748b">Not a budgeted position on the Locations tab: ${_op.other}</p>` : ''}
  ${_op.rows.some(r => (r.positions % 1) || (r.filled % 1)) ? `<p style="font-size:8pt;color:#64748b">${FRACTION_NOTE}</p>` : ''}` : ''}
  <div class="footer">
    NJTC Central Team Portal &bull; Confidential — For internal DOL reporting use only &bull; Impact Solutions Group LLC
  </div>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (!win) { alert('Pop-up blocked. Please allow pop-ups for this site and try again.'); return; }
    win.document.write(html);
    win.document.close();
    setTimeout(() => { win.print(); }, 600);
  }

  // ── Main render ───────────────────────────────────────────────────────────────
  window.renderDOLReport = function renderDOLReport(container) {
    if (!container) return;

    let _activePeriodId = 'sy2526';
    // Hire-date source for live periods: 'tracker' (Onsite Tracker · Offer Accepted, staff's
    // validation source) or 'census' (HR Master List · ADP Employee Census hire date).
    let _hireSource = 'tracker';
    try { if (localStorage.getItem('njtc_dol_hire_source') === 'census') _hireSource = 'census'; } catch (e) {}
    let _censusPending = [];
    let _censusSource  = 'live';  // 'live' | 'snapshot' | 'none' — where census rows came from
    let _censusUntyped = [];      // separations with no Termination Type (not in Vol/Invol)
    let _undatedSeps   = [];   // Summer separations with no Termination Date (portal-only note)
    const today = new Date();
    for (const p of PERIODS) {
      if (today >= p.start && today <= p.end) { _activePeriodId = p.id; break; }
    }

    // Onsite Tracker roster: Site Analytics' parse if loaded, else the HR
    // widget's live roster (loaded below via fetchLiveOnsiteData).
    function trackerRows() {
      if (window.NJTC_ONSITE_TRACKER && window.NJTC_ONSITE_TRACKER.length) return window.NJTC_ONSITE_TRACKER;
      return (window._njtcOnsiteRoster2627 || []).map(r => ({
        cycle:         r.cycle,
        role:          r.role,
        fullName:      r.name,
        offerAccepted: r.offerAccepted,
        location:      r.location || '',
        district:      r.district || '',
        isPreApp:      /pre-?apprentice|\bpace\b/i.test(r.role || ''),
        isTerminated:  (r.terminated || '').toLowerCase() === 'yes',
        termDate:      r.termDate,
        resignType:    r.resignType,
      }));
    }

    function getEmployees(period) {
      if (period.source === 'hr_emps') return normalizeHREmps();
      _censusPending = [];
      _censusUntyped = [];
      if (period.source === 'snapshot') {
        _undatedSeps = [];
        const nk = n => (n || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
        const emps = SUMMER_2026_SNAPSHOT.map(([name, role, location, hire, progEnd]) => ({
          name, role, location, startDate: parseDate(hire), termDate: null, terminated: false,
          resignType: '', cycle: 'summer 2026', progEndDate: parseDate(progEnd),
        }));
        const byName = new Map(emps.map(e => [nk(e.name), e]));
        // Personal separations recorded on the Terminations tab (Summer 2026 cycle)
        (window._njtcOnsiteTerms2627 || [])
          .filter(t => /summer 2026/i.test(t.cycle || ''))
          .map(normalizeTerminationRow).filter(Boolean)
          .forEach(t => {
            if (!t.termDate) _undatedSeps.push(t.name);
            const ex = byName.get(nk(t.name));
            if (ex) { ex.terminated = true; ex.termDate = t.termDate; ex.resignType = t.resignType; ex.progEndDate = null; }
            else { t.progEndDate = null; emps.push(t); }
          });
        return emps;
      }
      if (period.hrYear && _hireSource === 'census') {
        const c = normalizeCensusEmps(period);
        _censusPending = c.pending;
        _censusSource  = c.source;
        _censusUntyped = c.employees.filter(e => e.terminated && e.termDate && !e.resignType)
          .map(e => e.name).sort();
        // Site for program completions comes from the Onsite Tracker (same names as Locations)
        const nkT = n => (n || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(t => t.length > 1).sort().join(' ');
        const siteBy = new Map(trackerRows().map(r => [nkT(r.fullName), r]));
        c.employees.forEach(e => { const t = siteBy.get(nkT(e.name)); if (t) { e.location = t.location || ''; e.district = t.district || ''; } });
        assignSiteProgramEnds(c.employees, cycleMatchOf(period), period.start);
        return c.employees;
      }
      const cycleMatch = period.cycleKey.toLowerCase();
      const inCycle    = r => (r.cycle || '').toLowerCase().includes(cycleMatch);
      const nk         = n => (n || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();

      const employees = trackerRows()
        .filter(inCycle)
        .map(r => normalizeTrackerRow(r, period.start))
        .filter(Boolean);

      // Merge the Terminations tab — attach to an existing roster entry when the
      // person is still listed there, otherwise add them as a separated employee.
      const byName = new Map(employees.map(e => [nk(e.name), e]));
      (window._njtcOnsiteTerms2627 || [])
        .filter(inCycle)
        .map(normalizeTerminationRow)
        .filter(Boolean)
        .forEach(t => {
          const existing = byName.get(nk(t.name));
          if (existing) {
            existing.terminated = true;
            existing.termDate   = t.termDate || existing.termDate;
            existing.resignType = t.resignType || existing.resignType;
          } else {
            employees.push(t);
            byName.set(nk(t.name), t);
          }
        });
      assignSiteProgramEnds(employees, cycleMatch, period.start);
      return employees;
    }

    // One period's month-by-month stats (each stat tagged with its period label).
    function buildPeriod(p) {
      const employees = getEmployees(p);
      // Live tracker periods stop at the current month so in-progress months
      // count acceptances "thus far" and future months aren't shown.
      const rangeEnd  = (p.source === 'tracker' && today < p.end)
        ? new Date(today.getFullYear(), today.getMonth(), 1) : p.end;
      const months    = today < p.start ? [] : monthsInRange(p.start, rangeEnd);
      const newHireOverride = p.id === 'sy2526' ? SY2526_NEW_HIRE_COUNTS : null;
      // Pass period into computeMonthStats so program-end path knows the source
      const stats     = months.map(mk => Object.assign(computeMonthStats(employees, mk, newHireOverride, p), { periodLabel: p.label }));
      return { period: p, employees, stats, openings: computeOpenings(p) };
    }

    function render() {
      // "All Time" stacks every period (SY 25-26, Summer 2026, SY 26-27) in order;
      // each program period keeps its own roster, so totals are summed per period.
      const isAll     = _activePeriodId === 'all';
      const parts     = isAll ? PERIODS.map(buildPeriod) : [buildPeriod(PERIODS.find(p => p.id === _activePeriodId))];
      const period    = isAll ? { id: 'all', label: 'All Time', source: 'all' } : parts[0].period;
      const hrPeriod  = isAll ? PERIODS.find(p => p.hrYear) : (period.hrYear ? period : null);
      const stats     = parts.reduce((a, x) => a.concat(x.stats), []);
      const positions = parts.reduce((a, x) => a + x.employees.length, 0);
      const openings  = isAll ? null : parts[0].openings;
      const roles     = computeRoleStats(parts, today);

      const totalProgEnd = stats.reduce((a, s) => a + s.programEnd, 0);
      const totalVol     = stats.reduce((a, s) => a + s.voluntary, 0);
      const totalInvol   = stats.reduce((a, s) => a + s.involuntary, 0);

      const periodBtns = PERIODS.concat([{ id: 'all', label: 'All Time' }]).map(p =>
        `<button class="pst-tab${p.id === _activePeriodId ? ' active' : ''}" onclick="window.__dolSetPeriod('${p.id}')" style="font-size:.8rem">${p.label}</button>`
      ).join('');

      const monthRows = parts.map(x =>
        (isAll ? `<div style="font-size:.8rem;font-weight:800;color:var(--navy);margin:1rem 0 .5rem">${x.period.label}</div>` : '')
        + (x.stats.map(s => renderMonthCard(s, false)).join('')
           || (isAll ? '<p style="color:var(--muted);font-size:.8rem">No months yet.</p>' : ''))
      ).join('');

      // Program Completion callout strip — only visible when totalProgEnd > 0
      const progStrip = totalProgEnd > 0 ? `
        <div style="background:linear-gradient(135deg,#0c4a6e,#0369a1);color:#fff;border-radius:12px;padding:1.125rem 1.25rem;margin-bottom:1.5rem;display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap">
          <div style="font-size:2.25rem;font-weight:800;color:#7dd3fc">${totalProgEnd}</div>
          <div>
            <div style="font-size:.875rem;font-weight:700;margin-bottom:.2rem">Program Completion Separations</div>
            <div style="font-size:.75rem;opacity:.8;max-width:480px">Staff whose employment concluded because their partner program ended per the contracted schedule — not resignations or performance actions. Counted separately for accurate DOL reporting.</div>
          </div>
          <div style="margin-left:auto;display:flex;gap:1.5rem;flex-wrap:wrap">
            <div style="text-align:center"><div style="font-size:1.5rem;font-weight:800;color:#7dd3fc">${totalVol}</div><div style="font-size:.68rem;opacity:.75;text-transform:uppercase;letter-spacing:.06em">Voluntary</div></div>
            <div style="text-align:center"><div style="font-size:1.5rem;font-weight:800;color:#fca5a5">${totalInvol}</div><div style="font-size:.68rem;opacity:.75;text-transform:uppercase;letter-spacing:.06em">Involuntary</div></div>
            <div style="text-align:center"><div style="font-size:1.5rem;font-weight:800">${totalProgEnd}</div><div style="font-size:.68rem;opacity:.75;text-transform:uppercase;letter-spacing:.06em">Prog. End</div></div>
          </div>
        </div>` : '';

      container.innerHTML = `
        <div style="padding:.5rem 0 1.5rem">
          <!-- Header -->
          <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:.75rem;margin-bottom:1.25rem">
            <div>
              <div style="font-size:1.05rem;font-weight:800;color:var(--navy);margin-bottom:.25rem">📊 DOL Monthly Employment Report</div>
              <div style="font-size:.78rem;color:var(--muted)">Monthly snapshot for U.S. Department of Labor data collection. Pre-apprentices excluded. Program Completion Separations reported as a distinct category.</div>
            </div>
            <div style="display:flex;gap:.5rem;flex-wrap:wrap">
              <button onclick="window.__dolExportCSV()" style="font-size:.78rem;padding:.45rem .9rem;background:var(--surface);border:1.5px solid var(--border);border-radius:8px;cursor:pointer;font-weight:600;color:var(--navy)">⬇ CSV</button>
              <button onclick="window.__dolExportPDF()" style="font-size:.78rem;padding:.45rem .9rem;background:var(--accent,#2563eb);color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:700">🖨 PDF Report</button>
            </div>
          </div>

          <!-- Period selector -->
          <div style="display:flex;gap:.5rem;align-items:center;margin-bottom:1.5rem;flex-wrap:wrap">
            <span style="font-size:.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em">Period</span>
            ${periodBtns}
          </div>

          ${hrPeriod ? `
          <!-- Hire-date source toggle -->
          <div style="display:flex;gap:.5rem;align-items:center;margin:-.75rem 0 1rem;flex-wrap:wrap">
            <span style="font-size:.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em">Hire dates</span>
            <button class="pst-tab${_hireSource === 'tracker' ? ' active' : ''}" onclick="window.__dolSetHireSource('tracker')" style="font-size:.8rem">Onsite Tracker <span style="opacity:.6;font-size:.7rem">Offer Accepted</span></button>
            <button class="pst-tab${_hireSource === 'census' ? ' active' : ''}" onclick="window.__dolSetHireSource('census')" style="font-size:.8rem">HR Employee Census <span style="opacity:.6;font-size:.7rem">ADP hire date</span></button>
          </div>
          <div style="font-size:.74rem;color:#475569;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.5rem .75rem;margin-bottom:1rem;line-height:1.5">
            <span style="font-size:.66rem;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em">Portal only — not included in CSV/PDF downloads</span><br>
            ${_hireSource === 'census'
              ? `${isAll ? `${hrPeriod.label}: ` : ''}Source: <strong>HR Master List (${hrPeriod.hrYear})</strong> · hire month = <strong>Hire Date (ADP Census)</strong> · separations = Termination Date (ADP Termination Date if blank).
                 ${!window._hrDataFetched ? '<br>⏳ Loading HR Master List…' : ''}
                 ${window._hrDataFetched && _censusSource === 'snapshot'
                   ? `<br><span style="color:#b45309"><strong>Showing the HR Dashboard Data file (Master List, ${hrPeriod.hrYear}, ${SY2627_CENSUS_SNAPSHOT_DATE}).</strong> The live HR Master List did not deliver ${hrPeriod.hrYear} rows${window._njtcHRFetchNote ? ` (${String(window._njtcHRFetchNote).replace(/</g,'&lt;')})` : ''}. Live rows replace this file automatically once the sheet loads.</span>`
                   : ''}
                 ${_censusUntyped.length ? `<br><span style="color:#b45309"><strong>${_censusUntyped.length}</strong> separation${_censusUntyped.length === 1 ? '' : 's'} with no Termination Type — counted in separations, but not as Voluntary or Involuntary until HR fills it in: ${_censusUntyped.map(n => n.replace(/</g,'&lt;')).join(', ')}</span>` : ''}
                 ${_censusPending.length ? `<br><span style="color:#b45309"><strong>${_censusPending.length}</strong> on the Master List with no ADP hire date yet — not counted: ${_censusPending.map(n => n.replace(/</g,'&lt;')).join(', ')}</span>` : ''}`
              : `${isAll ? `${hrPeriod.label}: ` : ''}Source: <strong>Onsite Tracker</strong> · hire month = <strong>Offer Accepted (DATE)</strong> · separations = Terminations tab.`}
          </div>` : ''}

          ${(period.source === 'snapshot' || isAll) ? `
          <div style="font-size:.74rem;color:#475569;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.5rem .75rem;margin-bottom:1rem;line-height:1.5">
            <span style="font-size:.66rem;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em">Portal only — not included in CSV/PDF downloads</span><br>
            Summer 2026: fixed snapshot (${SUMMER_2026_SNAPSHOT.length} employees, pre-apprentices excluded) · hire month = Offer Accepted · program completion = site End Date.
            ${_undatedSeps.length ? `<br><span style="color:#b45309">Separation on the Terminations tab with no Termination Date — counted as a hire, not yet as a separation: ${_undatedSeps.map(n => n.replace(/</g,'&lt;')).join(', ')}</span>` : ''}
          </div>` : ''}

          <!-- Summary strip -->
          <div style="display:flex;gap:.75rem;flex-wrap:wrap;margin-bottom:1.25rem">
            ${statCard('Total Positions', positions, period.label, 'var(--navy)')}
            ${statCard('Total New Hires', stats.reduce((a,s)=>a+s.newHires,0), 'across period', '#059669')}
            ${statCard('Total Voluntary', totalVol, 'resignations', '#d97706')}
            ${statCard('Total Involuntary', totalInvol, 'terminations', '#dc2626')}
            ${totalProgEnd > 0 ? statCard('Program Completions', totalProgEnd, 'program-driven', '#0ea5e9') : ''}
          </div>

          <!-- Program completion callout -->
          ${progStrip}

          <!-- Month-by-month -->
          <div style="margin-bottom:1.75rem">
            <div style="font-size:.78rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:.75rem">Month-by-Month Breakdown</div>
            ${monthRows || '<p style="color:var(--muted);font-size:.85rem">No data available for this period.</p>'}
          </div>

          <!-- Staff by role (from the selected roster) -->
          <div style="margin-bottom:1.75rem">
            <div style="font-size:.78rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:.75rem">Staff by Role</div>
            <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:10px;padding:1rem;overflow-x:auto">
              ${renderRoleTable(roles)}
            </div>
          </div>

          <!-- Open positions -->
          <div>
            <div style="font-size:.78rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:.75rem">Open Positions</div>
            <div style="background:var(--surface);border:1.5px solid var(--border);border-radius:10px;padding:1rem">
              ${isAll ? '<p style="color:var(--muted);font-size:.85rem">Select a single period to see open positions.</p>' : renderOpeningsTable(openings, roles)}
            </div>
            ${period.source === 'tracker' && !trackerRows().length ? `<p style="color:#d97706;font-size:.78rem;margin-top:.5rem">${_loading ? '⏳ Loading Onsite Tracker…' : '⚠ Onsite Tracker could not be loaded — try refreshing the page.'}</p>` : ''}
          </div>
        </div>`;

      window.__dolSetPeriod = function(id) { _activePeriodId = id; render(); };
      window.__dolSetHireSource = function(src) {
        _hireSource = src === 'census' ? 'census' : 'tracker';
        try { localStorage.setItem('njtc_dol_hire_source', _hireSource); } catch (e) {}
        if (_hireSource === 'census' && !window._hrDataFetched && typeof window.fetchLiveHRData === 'function') {
          Promise.resolve(window.fetchLiveHRData()).catch(() => {}).then(() => { if (container.isConnected) render(); });
        }
        render();
      };
      // Downloads are submitted to DOL: they carry only the selected source's counts —
      // never the source name or the on-screen "not counted" / discrepancy notes.
      window.__dolExportCSV = function() { exportCSV(stats, period.label, roles, isAll ? undefined : openings); };
      window.__dolExportPDF = function() { exportPDF(stats, period.label, openings, isAll, roles); };
    }

    // Load the Onsite Tracker + Terminations tabs directly so the report doesn't
    // depend on Site Analytics having been opened first. Uses the shared 10-min
    // cache; re-renders once fresh data arrives so new acceptances show up.
    let _loading = false;
    if (typeof window.fetchLiveOnsiteData === 'function') {
      _loading = true;
      Promise.resolve(window.fetchLiveOnsiteData())
        .catch(e => console.warn('[DOL] Onsite data load failed:', e && e.message))
        .then(() => { _loading = false; if (container.isConnected) render(); });
    }

    // SY 25-26 and HR Census mode read the live HR Master List — load it if Talent
    // Analytics hasn't yet, so numbers never depend on which tab was opened first.
    if (!window._hrDataFetched && typeof window.fetchLiveHRData === 'function') {
      Promise.resolve(window.fetchLiveHRData()).catch(() => {}).then(() => { if (container.isConnected) render(); });
    }

    render();
  };
})();
