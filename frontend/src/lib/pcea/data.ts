/**
 * PCEA demonstration content.
 *
 * IMPORTANT - provenance of this data:
 *   • Church names, presbyteries and towns are drawn from public PCEA
 *     structure. Service times, contacts and leadership are SAMPLE values.
 *   • Everything here is labelled "Demonstration data" in the interface and
 *     must be replaced by verified records from the Church's own registry
 *     before public use.
 *   • No real financial records, membership numbers or official appointments
 *     are represented. `verification` marks what is verified vs sample.
 */

export type Verification = "verified" | "demonstration";

export interface ServiceTime {
  day: string;
  time: string;
  label: string;
  language?: string;
}

export interface Church {
  id: string;
  slug: string;
  name: string;
  parish: string;
  presbytery: string;
  town: string;
  county: string;
  address: string;
  phone: string;
  email: string;
  verification: Verification;
  serviceTimes: ServiceTime[];
  minister: { name: string; role: string; verification: Verification } | null;
  organisations: string[];
  live: "live" | "upcoming" | "offline";
  coordinates: { lat: number; lng: number };
  summary: string;
  accent: string;
  facilities: string[];
  /** Set only for churches read from the directory API. */
  congregationId?: string;
  livestreamUrl?: string;
  website?: string;
}

export const CHURCHES: Church[] = [
  {
    id: "ch-001",
    slug: "st-andrews-nairobi",
    name: "PCEA St. Andrew's Church",
    parish: "St. Andrew's Parish",
    presbytery: "Nairobi Presbytery",
    town: "Nairobi",
    county: "Nairobi County",
    address: "Parliament Road, Nairobi CBD",
    phone: "+254 20 000 0001",
    email: "standrews@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "7:00 AM", label: "Early Service", language: "English" },
      { day: "Sunday", time: "9:00 AM", label: "Main Service", language: "English / Kiswahili" },
      { day: "Wednesday", time: "6:00 PM", label: "Mid-week Service", language: "English" },
    ],
    minister: { name: "Sample Minister", role: "Parish Minister", verification: "demonstration" },
    organisations: ["PCMF", "Women's Guild", "Youth", "Church School", "Evangelism"],
    live: "live",
    coordinates: { lat: -1.2864, lng: 36.8172 },
    summary:
      "A historic city-centre congregation serving Nairobi's business district, students and the surrounding estates.",
    accent: "#1B2E8C",
    facilities: ["Wheelchair access", "Hearing loop", "Parking", "Sunday School hall"],
  },
  {
    id: "ch-002",
    slug: "kikuyu-parish",
    name: "PCEA Kikuyu Parish",
    parish: "Kikuyu Parish",
    presbytery: "Nairobi Presbytery",
    town: "Kikuyu",
    county: "Kiambu County",
    address: "Kikuyu Town, near the Mission",
    phone: "+254 20 000 0002",
    email: "kikuyu@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "8:30 AM", label: "Main Service", language: "Kikuyu / English" },
      { day: "Sunday", time: "11:00 AM", label: "Second Service", language: "Kikuyu" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "YPCMF", "Church School"],
    live: "offline",
    coordinates: { lat: -1.2464, lng: 36.6628 },
    summary:
      "One of the oldest PCEA congregations, rooted in the Kikuyu mission station and surrounded by schools and hospitals.",
    accent: "#2F6B3F",
    facilities: ["Heritage hall", "Church school", "Parking"],
  },
  {
    id: "ch-003",
    slug: "mombasa-memorial",
    name: "PCEA Mombasa Memorial Cathedral",
    parish: "Mombasa Parish",
    presbytery: "Coast Presbytery",
    town: "Mombasa",
    county: "Mombasa County",
    address: "Nkrumah Road, Mombasa Island",
    phone: "+254 41 000 0003",
    email: "mombasa@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "8:00 AM", label: "Main Service", language: "Kiswahili / English" },
      { day: "Sunday", time: "10:30 AM", label: "Youth Service", language: "English" },
    ],
    minister: { name: "Sample Minister", role: "Cathedral Minister", verification: "demonstration" },
    organisations: ["PCMF", "Women's Guild", "Youth", "Boys and Girls Brigade"],
    live: "upcoming",
    coordinates: { lat: -4.0547, lng: 39.6655 },
    summary:
      "A coastal cathedral congregation with a long history of education, mission and community service on the island.",
    accent: "#0F766E",
    facilities: ["Cathedral hall", "Wheelchair access", "Parking", "Livestream"],
  },
  {
    id: "ch-004",
    slug: "nakuru-east",
    name: "PCEA Nakuru East Church",
    parish: "Nakuru East Parish",
    presbytery: "Nakuru Presbytery",
    town: "Nakuru",
    county: "Nakuru County",
    address: "Kenyatta Avenue, Nakuru",
    phone: "+254 51 000 0004",
    email: "nakurueast@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "9:00 AM", label: "Main Service", language: "Kiswahili" },
      { day: "Sunday", time: "11:30 AM", label: "English Service", language: "English" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "Youth", "Christian Education"],
    live: "offline",
    coordinates: { lat: -0.3031, lng: 36.08 },
    summary:
      "A growing Rift Valley congregation with an active youth ministry and community feeding programme.",
    accent: "#9A5B13",
    facilities: ["Church school", "Feeding kitchen", "Parking"],
  },
  {
    id: "ch-005",
    slug: "kisumu-central",
    name: "PCEA Kisumu Central Church",
    parish: "Kisumu Parish",
    presbytery: "Nyanza Presbytery",
    town: "Kisumu",
    county: "Kisumu County",
    address: "Oginga Odinga Street, Kisumu",
    phone: "+254 57 000 0005",
    email: "kisumu@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "8:00 AM", label: "Main Service", language: "Dholuo / Kiswahili" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "Youth", "Evangelism"],
    live: "offline",
    coordinates: { lat: -0.0917, lng: 34.768 },
    summary:
      "A lakeside congregation serving Kisumu town and neighbouring informal settlements.",
    accent: "#1D4ED8",
    facilities: ["Wheelchair access", "Hall for hire"],
  },
  {
    id: "ch-006",
    slug: "eldoret-town",
    name: "PCEA Eldoret Town Church",
    parish: "Eldoret Parish",
    presbytery: "Eldoret Presbytery",
    town: "Eldoret",
    county: "Uasin Gishu County",
    address: "Uganda Road, Eldoret",
    phone: "+254 53 000 0006",
    email: "eldoret@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "9:00 AM", label: "Main Service", language: "Kiswahili / English" },
      { day: "Friday", time: "5:30 PM", label: "Youth Fellowship", language: "English" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "Youth", "Church School"],
    live: "offline",
    coordinates: { lat: 0.5143, lng: 35.2698 },
    summary:
      "A university-town congregation with strong student and young-professional fellowships.",
    accent: "#7C2D12",
    facilities: ["Student centre", "Parking", "Church school"],
  },
  {
    id: "ch-007",
    slug: "thika-town",
    name: "PCEA Thika Town Church",
    parish: "Thika Parish",
    presbytery: "Nairobi Presbytery",
    town: "Thika",
    county: "Kiambu County",
    address: "Commercial Street, Thika",
    phone: "+254 20 000 0007",
    email: "thika@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "8:30 AM", label: "Main Service", language: "Kikuyu / Kiswahili" },
      { day: "Sunday", time: "10:30 AM", label: "English Service", language: "English" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "YPCMF", "Evangelism"],
    live: "offline",
    coordinates: { lat: -1.0333, lng: 37.0693 },
    summary:
      "An industrial-belt parish with a long-standing men's fellowship and community outreach.",
    accent: "#B45309",
    facilities: ["Hall for hire", "Parking", "Wheelchair access"],
  },
  {
    id: "ch-008",
    slug: "meru-town",
    name: "PCEA Meru Town Church",
    parish: "Meru Parish",
    presbytery: "Meru Presbytery",
    town: "Meru",
    county: "Meru County",
    address: "Kenya Methodist University Road, Meru",
    phone: "+254 64 000 0008",
    email: "meru@example.pcea.or.ke",
    verification: "demonstration",
    serviceTimes: [
      { day: "Sunday", time: "9:00 AM", label: "Main Service", language: "Kimeru / Kiswahili" },
      { day: "Sunday", time: "11:30 AM", label: "Second Service", language: "Kimeru" },
    ],
    minister: null,
    organisations: ["PCMF", "Women's Guild", "Youth", "JPRC"],
    live: "offline",
    coordinates: { lat: 0.0463, lng: 37.6559 },
    summary:
      "A Mount Kenya congregation with a strong agricultural community and youth outreach.",
    accent: "#166534",
    facilities: ["Church school", "Agricultural demonstration plot"],
  },
];

export interface Sermon {
  id: string;
  slug: string;
  title: string;
  speaker: string;
  role: string;
  scripture: string;
  date: string;
  duration: string;
  series: string;
  summary: string;
  provider: "youtube" | "demo";
  /** Configured via NEXT_PUBLIC_STREAM_URL / NEXT_PUBLIC_YOUTUBE_ID when available. */
  videoId?: string;
  /** Full embed or watch URL for sermons read from the API. */
  videoUrl?: string;
  /** Service language, such as English or Kikuyu, when the church set one. */
  language?: string;
  accent: string;
}

export const SERMONS: Sermon[] = [
  {
    id: "sm-001",
    slug: "the-fire-that-leads",
    title: "The Fire That Leads",
    speaker: "Sample Preacher",
    role: "Parish Minister",
    scripture: "Exodus 13:21-22",
    date: "2026-11-01",
    duration: "38 min",
    series: "Rooted in the Wilderness",
    summary:
      "God's presence does not remove the desert - it accompanies us through it. A reflection on the flame that led Israel and the Spirit that leads the Church.",
    provider: "demo",
    accent: "#1B2E8C",
  },
  {
    id: "sm-002",
    slug: "one-bread-one-body",
    title: "One Bread, One Body",
    speaker: "Sample Preacher",
    role: "Parish Minister",
    scripture: "1 Corinthians 10:16-17",
    date: "2026-10-25",
    duration: "32 min",
    series: "The Communion Table",
    summary:
      "What the Lord's Supper says about a congregation that is not yet whole, and the table that refuses to let us stay strangers.",
    provider: "demo",
    accent: "#7A2028",
  },
  {
    id: "sm-003",
    slug: "faith-love-hope-at-work",
    title: "Faith, Love, Hope at Work",
    speaker: "Sample Preacher",
    role: "Ministry Leader",
    scripture: "1 Thessalonians 1:3",
    date: "2026-10-18",
    duration: "41 min",
    series: "Ordinary Faithfulness",
    summary:
      "The three words on the PCEA crest are not decoration. They are a description of a life lived deliberately in public.",
    provider: "demo",
    accent: "#0F5132",
  },
  {
    id: "sm-004",
    slug: "the-dove-and-the-deep",
    title: "The Dove and the Deep",
    speaker: "Sample Preacher",
    role: "Parish Minister",
    scripture: "Genesis 8:8-11",
    date: "2026-10-11",
    duration: "35 min",
    series: "Rooted in the Wilderness",
    summary:
      "Waiting is a spiritual discipline. The dove returned twice before it found dry ground - and so do we.",
    provider: "demo",
    accent: "#155E75",
  },
];

export interface ChurchEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  ministry?: string;
  category: string;
  description: string;
  status: Verification;
}

export const EVENTS: ChurchEvent[] = [
  {
    id: "ev-001",
    title: "Sunday Worship & Holy Communion",
    date: "2026-11-08",
    time: "9:00 AM",
    venue: "PCEA St. Andrew's - Main Sanctuary",
    category: "Worship",
    description:
      "The Lord's Supper is celebrated at the main service. Elders will serve the congregation by district.",
    status: "demonstration",
  },
  {
    id: "ev-002",
    title: "PCMF Monthly Fellowship",
    date: "2026-11-14",
    time: "4:00 PM",
    venue: "Church Hall",
    ministry: "PCMF",
    category: "Fellowship",
    description:
      "Men's fellowship meeting: Bible study, family life, and the Ikobi ria gai community initiative.",
    status: "demonstration",
  },
  {
    id: "ev-003",
    title: "Women's Guild Annual Covenant Service",
    date: "2026-11-21",
    time: "10:00 AM",
    venue: "Church Hall",
    ministry: "Women's Guild",
    category: "Fellowship",
    description:
      "The Guild renews its covenant, welcomes new members and reports on community projects.",
    status: "demonstration",
  },
  {
    id: "ev-004",
    title: "Youth Career & Skills Morning",
    date: "2026-11-28",
    time: "9:00 AM",
    venue: "Youth Centre",
    ministry: "Youth",
    category: "Youth",
    description:
      "A morning on skills, applications and enterprise - the first PCEA Works community session.",
    status: "demonstration",
  },
  {
    id: "ev-005",
    title: "Community Food Collection - Ikobi ria gai",
    date: "2026-11-30",
    time: "8:00 AM",
    venue: "Church grounds",
    ministry: "PCMF",
    category: "Community",
    description:
      "Bring maize, beans, rice and cooking oil for households in the parish. Pledges can be made in the ministry space.",
    status: "demonstration",
  },
];

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  tag: string;
  ministry?: string;
  priority?: "normal" | "important";
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: "an-001",
    title: "Communion Sunday - 8 November",
    body:
      "Holy Communion will be celebrated at both services. Elders will assist with district arrangements; please arrive by 8:40 AM.",
    date: "2026-11-03",
    tag: "Worship",
    priority: "important",
  },
  {
    id: "an-002",
    title: "PCMF food collection opens",
    body:
      "The Ikobi ria gai collection for November is open. Pledge foodstuff or volunteer for the distribution team through the PCMF space.",
    date: "2026-11-02",
    tag: "PCMF",
    ministry: "PCMF",
  },
  {
    id: "an-003",
    title: "Guild covenant service",
    body:
      "Women's Guild members are invited to the annual covenant service on 21 November. Registration is open in the ministry space.",
    date: "2026-11-01",
    tag: "Women's Guild",
    ministry: "Women's Guild",
  },
  {
    id: "an-004",
    title: "Sunday School teachers' meeting",
    body:
      "A short briefing for all Sunday School teachers after the second service in the education wing.",
    date: "2026-10-30",
    tag: "Church School",
  },
];

export interface MinistryTheme {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  colour: string;
  colourDeep: string;
  onColour: string;
  accentSoft: string;
  coverPattern: "rays" | "weave" | "harvest";
  members: string;
  meeting: string;
  activities: string[];
  leadershipNotice: string;
  leaderRoles: { role: string; scope: string }[];
  initiatives?: {
    name: string;
    localName?: string;
    description: string;
    goal: string;
    raised: string;
    progress: number;
    needs: { item: string; pledged: string; target: string }[];
  };
}

export const MINISTRIES: MinistryTheme[] = [
  {
    id: "min-pcmf",
    slug: "pcmf",
    name: "Presbyterian Church Men's Fellowship",
    shortName: "PCMF",
    tagline: "Men rooted in the Word, serving the household and the community.",
    description:
      "PCMF gathers men of the congregation for Bible study, family discipleship, mentorship and practical community service. Fellowships meet monthly at parish level and report through the parish session.",
    colour: "#7A2028",
    colourDeep: "#4E1119",
    onColour: "#FFFFFF",
    accentSoft: "#FBEDEE",
    coverPattern: "weave",
    members: "Men of the congregation, 18 years and above",
    meeting: "Second Saturday, 4:00 PM - Church Hall",
    activities: [
      "Monthly Bible study and family-life session",
      "Ikobi ria gai foodstuff collection and distribution",
      "Mentorship for young men and YPCMF",
      "Church maintenance and ushering support",
    ],
    leadershipNotice:
      "Leadership appointments are made by the Parish Session and are subject to church approval. Names shown here are demonstration placeholders, not official appointments.",
    leaderRoles: [
      { role: "Chairperson", scope: "Parish PCMF" },
      { role: "Secretary", scope: "Parish PCMF" },
      { role: "Treasurer", scope: "Parish PCMF" },
    ],
    initiatives: {
      name: "Ikobi ria gai",
      localName: "A basket of food, a household restored",
      description:
        "A congregational foodstuff collection: members pledge maize, beans, rice and cooking oil, and the fellowship distributes to households identified with the parish pastoral team.",
      goal: "Pledge target for November",
      raised: "62% pledged",
      progress: 62,
      needs: [
        { item: "Maize (90kg bag)", pledged: "11", target: "20" },
        { item: "Beans (90kg bag)", pledged: "7", target: "12" },
        { item: "Cooking oil (20L)", pledged: "9", target: "15" },
        { item: "Rice (25kg bag)", pledged: "14", target: "20" },
      ],
    },
  },
  {
    id: "min-guild",
    slug: "womens-guild",
    name: "Women's Guild",
    shortName: "Guild",
    tagline: "A covenant of service, dignity and care across the parish.",
    description:
      "The Women's Guild is a covenanted fellowship of women in the congregation, gathered for Bible study, family welfare, mercy ministry and community development. The Guild's work is ordered by its own constitution within PCEA.",
    colour: "#A66B9E",
    colourDeep: "#6E4268",
    onColour: "#FFFFFF",
    accentSoft: "#F5ECF4",
    coverPattern: "rays",
    members: "Women of the congregation, 18 years and above",
    meeting: "First Sunday after second service - Guild Hall",
    activities: [
      "Covenant service and annual renewal",
      "Household visits and mercy ministry",
      "Skills and small-business training",
      "Support for church school and chaplaincy",
    ],
    leadershipNotice:
      "Guild leadership follows the Guild constitution and parish approval. Roles are shown for demonstration only.",
    leaderRoles: [
      { role: "Chairperson", scope: "Parish Guild" },
      { role: "Vice-Chairperson", scope: "Parish Guild" },
      { role: "Secretary", scope: "Parish Guild" },
    ],
    initiatives: {
      name: "Household Mercy Fund",
      description:
        "A discreet parish fund for school fees, medical support and bereavement, administered with the pastoral team.",
      goal: "Quarterly target",
      raised: "48% pledged",
      progress: 48,
      needs: [
        { item: "School fees support", pledged: "8", target: "20" },
        { item: "Bereavement support", pledged: "5", target: "10" },
      ],
    },
  },
  {
    id: "min-youth",
    slug: "youth",
    name: "PCEA Youth",
    shortName: "Youth",
    tagline: "Young people in worship, discipleship and public life.",
    description:
      "The youth ministry gathers teenagers and young adults for worship, discipleship, mentorship and service.",
    colour: "#2D8B5F",
    colourDeep: "#1B5A3D",
    onColour: "#FFFFFF",
    accentSoft: "#E8F4EE",
    coverPattern: "rays",
    members: "Young people aged 13-35",
    meeting: "Sunday 10:30 AM - Youth Centre",
    activities: ["Youth service", "Career and skills mornings", "Sports and arts", "Peer mentorship"],
    leadershipNotice: "Youth leadership structures are configurable per parish. Demonstration only.",
    leaderRoles: [
      { role: "Youth Leader", scope: "Parish Youth" },
      { role: "Secretary", scope: "Parish Youth" },
    ],
  },
  {
    id: "min-ypcmf",
    slug: "ypcmf",
    name: "Young Presbyterian Church Men's Fellowship",
    shortName: "YPCMF",
    tagline: "Young men growing into responsibility and service.",
    description:
      "YPCMF is the young men's fellowship, bridging youth and PCMF through mentorship, Bible study and service.",
    colour: "#1E90D6",
    colourDeep: "#135E8F",
    onColour: "#FFFFFF",
    accentSoft: "#E6F3FB",
    coverPattern: "weave",
    members: "Young men aged 18-35",
    meeting: "Third Saturday, 3:00 PM",
    activities: ["Mentorship with PCMF", "Bible study", "Community service"],
    leadershipNotice: "Demonstration roles only; appointments rest with the parish session.",
    leaderRoles: [{ role: "Chairperson", scope: "Parish YPCMF" }],
  },
  {
    id: "min-jprc",
    slug: "jprc",
    name: "JPRC",
    shortName: "JPRC",
    tagline: "A fellowship with its own order and reporting.",
    description:
      "JPRC operates with its own governance and reporting requirements, configured separately from other fellowships in this module.",
    colour: "#0F5132",
    colourDeep: "#08331F",
    onColour: "#FFFFFF",
    accentSoft: "#E9F5EE",
    coverPattern: "harvest",
    members: "Configured per parish",
    meeting: "Configured per parish",
    activities: ["Configured per parish"],
    leadershipNotice: "Governance for this organisation is configurable and must be approved by the Church.",
    leaderRoles: [],
  },
  {
    id: "min-church-school",
    slug: "church-school",
    name: "Church School",
    shortName: "Church School",
    tagline: "Children nurtured in the faith, with privacy by design.",
    description:
      "Church School gathers children for age-appropriate Christian education. Child records are held separately and never exposed through public discovery.",
    colour: "#B45309",
    colourDeep: "#7C3A06",
    onColour: "#FFFFFF",
    accentSoft: "#FDF1E3",
    coverPattern: "harvest",
    members: "Children and teachers of the parish",
    meeting: "Sunday 9:00 AM - Education wing",
    activities: ["Sunday classes", "Teachers' training", "Children's worship"],
    leadershipNotice: "Child safeguarding rules apply. Demonstration only.",
    leaderRoles: [{ role: "Church School Coordinator", scope: "Parish" }],
  },
  {
    id: "min-christian-education",
    slug: "christian-education",
    name: "Christian Education",
    shortName: "Christian Education",
    tagline: "Teaching, catechism and formation for every age.",
    description:
      "The Christian Education committee oversees catechism, adult formation and teacher training across the parish.",
    colour: "#0E7490",
    colourDeep: "#075063",
    onColour: "#FFFFFF",
    accentSoft: "#E7F5F8",
    coverPattern: "rays",
    members: "Catechists, teachers and learners",
    meeting: "Quarterly - Parish office",
    activities: ["Catechism classes", "Teacher training", "Adult formation"],
    leadershipNotice: "Committee roles are demonstration placeholders.",
    leaderRoles: [{ role: "Committee Chairperson", scope: "Parish" }],
  },
  {
    id: "min-choir",
    slug: "choir",
    name: "Church Choir",
    shortName: "Choir",
    tagline: "Leading the congregation in worship through song.",
    description:
      "The choir leads congregational singing on Sundays and at special services, and prepares music for Holy Communion, weddings and church festivals.",
    colour: "#6B5BA6",
    colourDeep: "#4A3D7E",
    onColour: "#FFFFFF",
    accentSoft: "#F0EDF8",
    coverPattern: "rays",
    members: "Singers and musicians of the congregation",
    meeting: "Thursday, 5:30 PM, Church Hall",
    activities: ["Sunday worship", "Weekly rehearsals", "Festival and Communion music", "Music training"],
    leadershipNotice: "Choir roles are demonstration placeholders.",
    leaderRoles: [
      { role: "Choir Director", scope: "Congregation" },
      { role: "Choir Secretary", scope: "Congregation" },
    ],
  },
  {
    id: "min-evangelism",
    slug: "evangelism",
    name: "Evangelism",
    shortName: "Evangelism",
    tagline: "Going out - presence, proclamation and welcome.",
    description:
      "The evangelism committee coordinates outreach, visitations and welcome for new members and visitors.",
    colour: "#2D7A6C",
    colourDeep: "#1A4D44",
    onColour: "#FFFFFF",
    accentSoft: "#E7F2F0",
    coverPattern: "rays",
    members: "Volunteers across the parish",
    meeting: "Monthly - Parish office",
    activities: ["Community outreach", "New member welcome", "Visitation"],
    leadershipNotice: "Demonstration roles only.",
    leaderRoles: [{ role: "Chairperson", scope: "Parish" }],
  },
  {
    id: "min-brigade",
    slug: "boys-and-girls-brigade",
    name: "Boys and Girls Brigade",
    shortName: "Brigade",
    tagline: "Discipline, service and faith for boys and girls.",
    description:
      "The Boys and Girls Brigade offers uniformed youth formation: discipline, service, camping and Christian teaching.",
    colour: "#374151",
    colourDeep: "#1F2937",
    onColour: "#FFFFFF",
    accentSoft: "#F0F1F3",
    coverPattern: "weave",
    members: "Boys and girls of the parish",
    meeting: "Saturday 3:00 PM",
    activities: ["Parade and drill", "Camps", "Community service"],
    leadershipNotice: "Demonstration only; safeguarding rules apply.",
    leaderRoles: [{ role: "Brigade Captain", scope: "Parish" }],
  },
];

export interface GivingCategory {
  id: string;
  label: string;
  description: string;
  restricted?: string;
}

export const GIVING_CATEGORIES: GivingCategory[] = [
  { id: "tithe", label: "Tithes", description: "Regular proportional giving to your home parish." },
  { id: "offering", label: "Offerings", description: "Service offerings and thanksgiving." },
  {
    id: "development",
    label: "Development",
    description: "Building, equipment and parish development projects.",
    restricted: "Allocated to the parish development fund.",
  },
  {
    id: "donation",
    label: "Donation",
    description: "A general gift to the work of the congregation.",
  },
  {
    id: "appeal",
    label: "Approved special appeal",
    description: "Ikobi ria gai food collection and approved parish appeals.",
    restricted: "Requires an approved appeal reference.",
  },
];

export const GIVING_METHODS = [
  {
    id: "mpesa",
    label: "M-Pesa",
    hint: "Safaricom STK push to your phone",
    status: "ready" as const,
    note: "Integration prepared. Live settlement requires approved Daraja credentials.",
  },
  {
    id: "card",
    label: "Card",
    hint: "Visa / Mastercard",
    status: "unavailable" as const,
    note: "Card acquiring is not enabled in this release.",
  },
  {
    id: "cash",
    label: "Cash / envelope",
    hint: "Recorded by the parish finance office",
    status: "manual" as const,
    note: "The church office records envelope giving in the parish register.",
  },
];

export interface MemberProfile {
  fullName: string;
  memberNumber: string;
  accountStatus: "demo-session";
  membershipStatus: "verified" | "pending" | "visitor";
  homeChurch: string;
  parish: string;
  fellowshipGroups: { name: string; role: string; status: Verification }[];
  ministries: string[];
  email: string;
  phone: string;
  joined: string;
}

export const MEMBER: MemberProfile = {
  fullName: "Grace Wanjiku",
  memberNumber: "PCEA-DEMO-004821",
  accountStatus: "demo-session",
  membershipStatus: "verified",
  homeChurch: "PCEA St. Andrew's Church",
  parish: "St. Andrew's Parish",
  fellowshipGroups: [
    { name: "Women's Guild", role: "Member", status: "demonstration" },
    { name: "Christian Education", role: "Volunteer teacher", status: "demonstration" },
  ],
  ministries: ["Women's Guild", "Christian Education"],
  email: "grace.demo@example.pcea.or.ke",
  phone: "+254 7XX XXX 482",
  joined: "2021",
};

export const NOTIFICATIONS = [
  {
    id: "nt-001",
    title: "Communion Sunday",
    body: "Holy Communion at both services on 8 November.",
    time: "2h ago",
    unread: true,
    href: "/home",
  },
  {
    id: "nt-002",
    title: "PCMF food collection",
    body: "November pledges for Ikobi ria gai are open.",
    time: "Yesterday",
    unread: true,
    href: "/ministries/pcmf",
  },
  {
    id: "nt-003",
    title: "Giving receipt available",
    body: "Your demonstration receipt for the November tithe is ready.",
    time: "3 days ago",
    unread: false,
    href: "/giving",
  },
];

/** Roles supported by the demonstration role switcher. */
export type PceaRole =
  | "VISITOR"
  | "MEMBER"
  | "ELDER"
  | "DEACON"
  | "MINISTER"
  | "CHURCH_ADMIN"
  | "FINANCE_OFFICER"
  | "MINISTRY_LEADER";

export interface RoleDefinition {
  id: PceaRole;
  label: string;
  scope: string;
  summary: string;
  can: string[];
  cannot: string[];
}

export const ROLES: RoleDefinition[] = [
  {
    id: "VISITOR",
    label: "Visitor",
    scope: "Public",
    summary: "Discover churches, watch, read and explore - no membership claimed.",
    can: ["Browse church directory", "Watch live and recorded services", "Request membership"],
    cannot: ["View member records", "Give as a member", "Access leadership tools"],
  },
  {
    id: "MEMBER",
    label: "Member",
    scope: "Home parish",
    summary: "A verified congregant of a home parish with giving and fellowship life.",
    can: ["Personal dashboard", "Give and view receipts", "Join fellowships", "Membership card"],
    cannot: ["View other members", "Record attendance for others"],
  },
  {
    id: "ELDER",
    label: "Elder",
    scope: "Parish - pastoral district",
    summary: "Pastoral oversight of a district within the parish.",
    can: ["View district members", "Communion service support", "Pastoral care follow-up"],
    cannot: ["Change financial records", "Appoint leaders"],
  },
  {
    id: "DEACON",
    label: "Deacon",
    scope: "Parish - mercy ministry",
    summary: "Mercy ministry, welfare and congregational care.",
    can: ["Welfare cases", "Home visits", "Care requests"],
    cannot: ["Modify giving records", "Publish announcements"],
  },
  {
    id: "MINISTER",
    label: "Minister",
    scope: "Parish",
    summary: "Word and sacrament, pastoral oversight of the congregation.",
    can: ["Publish worship content", "View parish pastoral summary", "Approve membership requests"],
    cannot: ["Alter finance ledgers", "Manage platform accounts"],
  },
  {
    id: "CHURCH_ADMIN",
    label: "Church Administrator",
    scope: "Parish",
    summary: "Operational administration of the parish.",
    can: ["Manage parish profile", "Publish notices", "Manage events and rotas"],
    cannot: ["Approve expenditure", "Change member giving"],
  },
  {
    id: "FINANCE_OFFICER",
    label: "Finance Officer",
    scope: "Parish - finance",
    summary: "Records and reconciles giving for the parish.",
    can: ["View giving ledger", "Issue receipts", "Reconcile M-Pesa"],
    cannot: ["Publish pastoral content", "Change membership status"],
  },
  {
    id: "MINISTRY_LEADER",
    label: "Ministry Leader",
    scope: "One organisation",
    summary: "Leads a single fellowship, with scope limited to that organisation.",
    can: ["Post to the ministry feed", "Manage ministry events", "Manage membership of that ministry"],
    cannot: ["Access another ministry", "View parish finance"],
  },
];

export const WORKS_PREVIEW = [
  {
    title: "Jobs",
    description: "Open roles shared by PCEA congregations and partners.",
    icon: "briefcase",
  },
  {
    title: "Gigs & freelance",
    description: "Short engagements for skills in the congregation.",
    icon: "sparkles",
  },
  {
    title: "Skills profile",
    description: "One identity, one professional profile across PCEA.",
    icon: "user",
  },
  {
    title: "AI CV & interview",
    description: "CV improvement, cover letters and interview preparation.",
    icon: "file",
  },
];

/** Format a number as Kenyan shillings. */
export function formatKes(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function churchBySlug(slug: string): Church | undefined {
  return CHURCHES.find((c) => c.slug === slug);
}

export function ministryBySlug(slug: string): MinistryTheme | undefined {
  return MINISTRIES.find((m) => m.slug === slug);
}

/** Resolve a ministry name (as stored on events) to its module slug. */
export function ministrySlugFor(name: string): string | undefined {
  const target = name.trim().toLowerCase();
  return MINISTRIES.find(
    (m) => m.shortName.toLowerCase() === target || m.name.toLowerCase() === target
  )?.slug;
}

export function sermonBySlug(slug: string): Sermon | undefined {
  return SERMONS.find((s) => s.slug === slug);
}
