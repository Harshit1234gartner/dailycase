import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SKILL_LABELS } from "../src/lib/constants";
import { istDateString, istDaysAgoString } from "../src/lib/date";
import { updateSkillProgress } from "../src/lib/skills";
import type { Scores } from "../src/types";

const prisma = new PrismaClient();

type Q = {
  type: "GUESSTIMATE" | "CASE_STUDY";
  title: string;
  prompt: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  tags: string[];
  idealApproach: string;
};

type ProfileConfig = {
  email: string;
  name: string;
  institute: string;
  branch: string;
  year: number;
  role: string;
  streak: { current: number; longest: number; lastActiveDaysAgo: number };
  baseline: Scores;
  peak: Scores;
};

const demoProfiles: ProfileConfig[] = [
  {
    email: "vikram@iitb.ac.in",
    name: "Vikram Shah",
    institute: "IIT Bombay",
    branch: "Aerospace",
    year: 4,
    role: "STUDENT",
    streak: { current: 22, longest: 26, lastActiveDaysAgo: 3 },
    baseline: {
      structuring: 7.0,
      assumptions: 6.9,
      quantReasoning: 6.5,
      communication: 7.1,
      creativity: 6.8,
    },
    peak: {
      structuring: 9.1,
      assumptions: 8.8,
      quantReasoning: 9.2,
      communication: 8.5,
      creativity: 8.3,
    },
  },
  {
    email: "meera@iitb.ac.in",
    name: "Meera Patel",
    institute: "IIT Bombay",
    branch: "Electrical",
    year: 3,
    role: "STUDENT",
    streak: { current: 18, longest: 21, lastActiveDaysAgo: 4 },
    baseline: {
      structuring: 6.2,
      assumptions: 7.2,
      quantReasoning: 6.8,
      communication: 7.5,
      creativity: 7.4,
    },
    peak: {
      structuring: 8.0,
      assumptions: 8.4,
      quantReasoning: 8.1,
      communication: 8.6,
      creativity: 8.3,
    },
  },
  {
    email: "roohi@iitb.ac.in",
    name: "Roohi Menon",
    institute: "IIT Bombay",
    branch: "Chemical",
    year: 2,
    role: "STUDENT",
    streak: { current: 20, longest: 24, lastActiveDaysAgo: 2 },
    baseline: {
      structuring: 7.4,
      assumptions: 7.6,
      quantReasoning: 6.8,
      communication: 8.0,
      creativity: 8.2,
    },
    peak: {
      structuring: 8.7,
      assumptions: 8.3,
      quantReasoning: 7.5,
      communication: 8.9,
      creativity: 9.0,
    },
  },
];

const dayMs = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function clamp(score: number) {
  return Math.round(Math.max(0, Math.min(10, score)) * 10) / 10;
}

function linearInterpolate(start: number, end: number, t: number) {
  return start + (end - start) * t;
}

function buildScores(profile: ProfileConfig, difficulty: string, type: string, step: number, total: number): Scores {
  const progress = total > 1 ? step / (total - 1) : 1;
  const scores: Scores = {
    structuring: linearInterpolate(profile.baseline.structuring, profile.peak.structuring, progress),
    assumptions: linearInterpolate(profile.baseline.assumptions, profile.peak.assumptions, progress),
    quantReasoning: linearInterpolate(profile.baseline.quantReasoning, profile.peak.quantReasoning, progress),
    communication: linearInterpolate(profile.baseline.communication, profile.peak.communication, progress),
    creativity: linearInterpolate(profile.baseline.creativity, profile.peak.creativity, progress),
  };

  if (type === "GUESSTIMATE") {
    scores.quantReasoning += 0.25;
    scores.assumptions += 0.1;
  } else {
    scores.communication += 0.25;
    scores.structuring += 0.1;
  }

  if (difficulty === "HARD") {
    scores.structuring -= 0.25;
    scores.quantReasoning -= 0.15;
  } else if (difficulty === "MEDIUM") {
    scores.structuring -= 0.1;
  } else {
    scores.creativity += 0.05;
  }

  const jitter = Math.sin(step / 3) * 0.18;
  return {
    structuring: clamp(scores.structuring + jitter),
    assumptions: clamp(scores.assumptions + jitter / 2),
    quantReasoning: clamp(scores.quantReasoning + jitter / 3),
    communication: clamp(scores.communication + jitter / 2),
    creativity: clamp(scores.creativity + jitter / 1.5),
  };
}

function makeAttemptText(questionTitle: string, type: string) {
  return type === "GUESSTIMATE"
    ? `I framed ${questionTitle} as a top-down sizing problem, stated key assumptions, and arrived at a reasoned estimate.`
    : `I broke down ${questionTitle} into core issues, analyzed trade-offs, and proposed a structured recommendation.`;
}

function makeModelAnswer(type: string) {
  return type === "GUESSTIMATE"
    ? "A strong answer starts with a size framework, clear assumptions, rough math, and a sanity check."
    : "A strong answer starts with a concise problem statement, a logical framework, prioritized issues, and a practical recommendation.";
}

function makeFeedback(scores: Scores) {
  const weakest = Object.entries(scores)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2)
    .map(([area]) => SKILL_LABELS[area as keyof Scores]);
  return `Good progress — keep sharpening ${weakest.join(" and ")} while preserving your strong streak on the rest.`;
}

function istNoonUtcDate(daysAgo: number) {
  const ist = new Date(Date.now() + IST_OFFSET_MS - daysAgo * dayMs);
  const [year, month, day] = ist.toISOString().slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function rotate<T>(items: T[], shift: number) {
  const normalized = ((shift % items.length) + items.length) % items.length;
  return items.slice(normalized).concat(items.slice(0, normalized));
}

const questions: Q[] = [
  {
    type: "GUESSTIMATE",
    title: "Piano tuners in Mumbai",
    prompt: "Estimate the number of piano tuners working in Mumbai.",
    difficulty: "MEDIUM",
    tags: ["market-sizing", "operations"],
    idealApproach:
      "Population (~20M) -> households (~5M) -> % owning pianos (~0.1%) = ~5000 pianos. Each tuned once/yr; a tuner does ~4/day x ~250 days = 1000/yr. ~5 tuners. Sanity check vs musicians/schools.",
  },
  {
    type: "GUESSTIMATE",
    title: "Daily chai cups in IIT campus",
    prompt: "Estimate the number of cups of chai sold daily on an IIT campus.",
    difficulty: "EASY",
    tags: ["market-sizing", "consumer"],
    idealApproach:
      "Campus pop ~8000 students+staff; ~70% drink chai; ~2 cups/day = ~11000. Add canteens/visitors. Order-of-magnitude 10k-15k.",
  },
  {
    type: "GUESSTIMATE",
    title: "Petrol pumps in Delhi",
    prompt: "How many petrol pumps are there in Delhi?",
    difficulty: "EASY",
    tags: ["market-sizing", "operations"],
    idealApproach:
      "~5M vehicles, ~1 fill/week -> ~700k fills/day. Pump serves ~1000 vehicles/day -> ~700 pumps. Cross-check with area coverage.",
  },
  {
    type: "GUESSTIMATE",
    title: "Annual diapers in India",
    prompt: "Estimate the annual market size (units) of baby diapers in India.",
    difficulty: "MEDIUM",
    tags: ["market-sizing", "consumer"],
    idealApproach:
      "~25M births/yr, 0-2 age band ~50M infants; penetration ~25%; ~4/day -> usage x penetration. Reach billions of units/yr.",
  },
  {
    type: "GUESSTIMATE",
    title: "Footfalls in a mall",
    prompt: "Estimate daily footfall in a large city mall.",
    difficulty: "EASY",
    tags: ["market-sizing", "retail"],
    idealApproach:
      "Operating 12h, peak vs off-peak; entries/min x hours. Cross-check with parking + store counts. ~15-30k weekday.",
  },
  {
    type: "GUESSTIMATE",
    title: "Smartphones sold in India per year",
    prompt: "Estimate the number of smartphones sold in India annually.",
    difficulty: "MEDIUM",
    tags: ["market-sizing", "technology"],
    idealApproach:
      "~600M users, replacement ~3 yrs -> 200M replacement + new users. ~150-170M/yr realistic.",
  },
  {
    type: "GUESSTIMATE",
    title: "Weight of a Boeing 747",
    prompt: "Estimate the empty weight of a Boeing 747.",
    difficulty: "HARD",
    tags: ["physical-estimation"],
    idealApproach:
      "Length ~70m, decompose into structure, engines (4x~4t), seats (400x100kg). Cross-check max takeoff ~400t. Empty ~180t.",
  },
  {
    type: "GUESSTIMATE",
    title: "ACs sold in Bangalore summer",
    prompt: "Estimate air conditioners sold in Bangalore during peak summer.",
    difficulty: "MEDIUM",
    tags: ["market-sizing", "consumer", "seasonality"],
    idealApproach:
      "Households ~3M; AC penetration ~30%; replacement+new ~10%/yr; summer share ~50% of annual sales.",
  },
  {
    type: "GUESSTIMATE",
    title: "Pizzas eaten in a day in NYC",
    prompt: "Estimate pizzas consumed in New York City per day.",
    difficulty: "EASY",
    tags: ["market-sizing", "food"],
    idealApproach: "~8M pop; ~10% have pizza/day; ~0.5 pizza each -> ~400k pizzas.",
  },
  {
    type: "GUESSTIMATE",
    title: "Streetlights in Bengaluru",
    prompt: "Estimate the number of streetlights in Bengaluru.",
    difficulty: "MEDIUM",
    tags: ["market-sizing", "infrastructure"],
    idealApproach: "Road length ~14000 km; lights every ~30m both sides -> ~900k. Sanity vs budget.",
  },
  {
    type: "GUESSTIMATE",
    title: "Golf balls in a school bus",
    prompt: "How many golf balls fit in a school bus?",
    difficulty: "HARD",
    tags: ["physical-estimation", "packing"],
    idealApproach: "Bus ~12x2.5x2m=60 m3; ball ~40 cm3; packing eff ~70% -> ~1M.",
  },
  {
    type: "GUESSTIMATE",
    title: "Coffee revenue at a railway station",
    prompt: "Estimate daily coffee revenue at a major railway station.",
    difficulty: "EASY",
    tags: ["market-sizing", "food", "revenue"],
    idealApproach: "Footfall ~300k; 5% buy coffee; INR40 each -> ~600k/day.",
  },
  {
    type: "GUESSTIMATE",
    title: "Wedding photographers in India",
    prompt: "Estimate the number of professional wedding photographers in India.",
    difficulty: "HARD",
    tags: ["market-sizing", "services"],
    idealApproach: "~10M weddings/yr; 30% hire pro; each does ~30/yr -> ~100k photographers.",
  },
  {
    type: "GUESSTIMATE",
    title: "Bandwidth for Netflix India",
    prompt: "Estimate peak bandwidth Netflix needs in India.",
    difficulty: "HARD",
    tags: ["market-sizing", "technology", "infrastructure"],
    idealApproach: "Subs ~6M; 10% concurrent at peak; 5 Mbps each -> ~3 Tbps. CDN caching reduces backbone.",
  },
  {
    type: "GUESSTIMATE",
    title: "Auto-rickshaws in Pune",
    prompt: "Estimate the number of auto-rickshaws in Pune.",
    difficulty: "EASY",
    tags: ["market-sizing", "transport"],
    idealApproach: "Pop ~6M; rides/day ~600k; auto does ~25/day -> ~24k autos.",
  },
  {
    type: "CASE_STUDY",
    title: "Regional airline profit drop",
    prompt:
      "A regional airline's profits dropped 30% QoQ. Diagnose the likely causes and recommend actions.",
    difficulty: "MEDIUM",
    tags: ["profitability", "operations", "transport"],
    idealApproach:
      "Profit = Rev - Cost. Rev: load factor, fares, routes. Cost: fuel, labor, maintenance. Isolate which moved. Recommend route rationalization, fuel hedging, dynamic pricing.",
  },
  {
    type: "CASE_STUDY",
    title: "Coffee chain expansion",
    prompt: "A coffee chain wants to enter tier-2 Indian cities. Should it? How?",
    difficulty: "MEDIUM",
    tags: ["market-entry", "growth", "retail"],
    idealApproach:
      "Market attractiveness (size, growth, competition), capability fit, entry mode (own vs franchise), pricing for lower incomes, unit economics. Recommend phased pilot.",
  },
  {
    type: "CASE_STUDY",
    title: "Falling app retention",
    prompt: "A fitness app's 30-day retention fell from 40% to 25%. Diagnose and fix.",
    difficulty: "MEDIUM",
    tags: ["technology", "product", "retention"],
    idealApproach:
      "Segment by cohort/channel/platform; check funnel; onboarding, notifications, content. Identify regression after release. A/B test fixes.",
  },
  {
    type: "CASE_STUDY",
    title: "Hospital wait times",
    prompt: "A hospital has long ER wait times. Diagnose and recommend operational fixes.",
    difficulty: "EASY",
    tags: ["operations", "healthcare", "process"],
    idealApproach:
      "Map patient flow; bottlenecks (triage, beds, labs, discharge). Demand vs capacity, staffing. Recommend triage redesign, fast-track, shift staffing.",
  },
  {
    type: "CASE_STUDY",
    title: "Declining FMCG margins",
    prompt: "A shampoo brand's margins fell 5pp. Find the cause and fix it.",
    difficulty: "HARD",
    tags: ["profitability", "consumer", "pricing"],
    idealApproach:
      "Margin = price - COGS. Decompose: input cost, mix, promo intensity, trade spend. Benchmark vs peers. Recommend pricing, mix shift, sourcing.",
  },
  {
    type: "CASE_STUDY",
    title: "EV maker capacity decision",
    prompt: "An EV startup must decide whether to build a new battery plant. Advise.",
    difficulty: "HARD",
    tags: ["operations", "investment", "manufacturing"],
    idealApproach:
      "Demand forecast vs capacity; build vs buy; capex/payback, supply risk, scalability. NPV + strategic optionality. Recommend with risk plan.",
  },
  {
    type: "CASE_STUDY",
    title: "Bank cross-sell",
    prompt: "A retail bank wants to increase products per customer. How?",
    difficulty: "MEDIUM",
    tags: ["growth", "financial-services", "marketing"],
    idealApproach:
      "Segment customers, identify white space, propensity models, bundle/incentivize, channel & UX, measure. Recommend top 2 cross-sell plays.",
  },
  {
    type: "CASE_STUDY",
    title: "Grocery store theft",
    prompt: "A grocery chain's shrinkage doubled. Diagnose and reduce it.",
    difficulty: "EASY",
    tags: ["operations", "retail", "process"],
    idealApproach:
      "Shrinkage = theft + spoilage + admin error. Isolate by store/category; controls, training, tech. Recommend targeted store fixes.",
  },
  {
    type: "CASE_STUDY",
    title: "Streaming price hike",
    prompt: "Should a streaming service raise prices 20%? Analyze the trade-offs.",
    difficulty: "MEDIUM",
    tags: ["pricing", "technology", "profitability"],
    idealApproach:
      "Elasticity, churn risk, competitor pricing, value perception, tiering. Model rev = price x subs. Recommend tiered increase with retention.",
  },
  {
    type: "CASE_STUDY",
    title: "PE due diligence on logistics",
    prompt: "A PE fund eyes a logistics firm. Is it a good buy? What to check?",
    difficulty: "HARD",
    tags: ["investment", "operations", "due-diligence"],
    idealApproach:
      "Market growth, competitive moat, unit economics, capex, customer concentration, synergies, exit. Valuation vs returns. Recommend with key risks.",
  },
  {
    type: "CASE_STUDY",
    title: "Restaurant declining sales",
    prompt: "A casual-dining chain's same-store sales fell 15%. Diagnose.",
    difficulty: "EASY",
    tags: ["profitability", "food", "retail"],
    idealApproach:
      "Sales = traffic x ticket. Decompose; menu, pricing, competition, service, location. Recommend menu/pricing and footfall drivers.",
  },
  {
    type: "CASE_STUDY",
    title: "Telecom churn spike",
    prompt: "A telecom operator's postpaid churn rose. Find why and stem it.",
    difficulty: "MEDIUM",
    tags: ["retention", "telecom", "profitability"],
    idealApproach:
      "Segment churn; network quality, pricing, competitor offers, service. Build retention offers, fix root cause. Quantify saved revenue.",
  },
  {
    type: "CASE_STUDY",
    title: "Edtech go-to-market",
    prompt: "An edtech startup needs a GTM plan for IIT aspirants. Build it.",
    difficulty: "MEDIUM",
    tags: ["market-entry", "growth", "education"],
    idealApproach:
      "TAM/SAM, ICP, channels (organic, influencers, coaching tie-ups), pricing, CAC/LTV, pilot metrics. Recommend phased GTM.",
  },
  {
    type: "CASE_STUDY",
    title: "Manufacturing yield loss",
    prompt: "A chip packaging line's yield dropped from 95% to 85%. Diagnose.",
    difficulty: "HARD",
    tags: ["operations", "manufacturing", "process"],
    idealApproach:
      "Map process steps; defect Pareto; recent changes (material, machine, people, method). Root-cause + control. Recommend corrective actions.",
  },
  {
    type: "CASE_STUDY",
    title: "Two-wheeler market share loss",
    prompt: "A two-wheeler maker lost 8pp share in a year. Recover it.",
    difficulty: "MEDIUM",
    tags: ["growth", "profitability", "manufacturing"],
    idealApproach:
      "Where lost (segment/region), why (product, price, dealer, EV shift). Portfolio, pricing, distribution, EV roadmap. Recommend 3 plays.",
  },
];

async function main() {
  const adminEmail = "admin@iitb.ac.in";
  const passwordHash = await bcrypt.hash("password123", 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      email: adminEmail,
      name: "Demo Admin",
      institute: "IIT Bombay",
      branch: "CSE",
      year: 3,
      role: "ADMIN",
      passwordHash,
    },
  });

  const studentEmail = "student@iitb.ac.in";
  await prisma.user.upsert({
    where: { email: studentEmail },
    update: {},
    create: {
      email: studentEmail,
      name: "Demo Student",
      institute: "IIT Bombay",
      branch: "Mechanical",
      year: 2,
      role: "STUDENT",
      passwordHash,
    },
  });

  for (const q of questions) {
    const exists = await prisma.question.findFirst({ where: { title: q.title } });
    if (exists) continue;
    await prisma.question.create({
      data: {
        type: q.type,
        title: q.title,
        prompt: q.prompt,
        difficulty: q.difficulty,
        tags: q.tags.join(","),
        idealApproach: q.idealApproach,
      },
    });
  }

  const questionRows = await prisma.question.findMany({ orderBy: { createdAt: "asc" } });
  const demoEmails = demoProfiles.map((profile) => profile.email);
  await prisma.user.deleteMany({ where: { email: { in: demoEmails } } });

  for (let profileIndex = 0; profileIndex < demoProfiles.length; profileIndex += 1) {
    const profile = demoProfiles[profileIndex];
    const user = await prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        institute: profile.institute,
        branch: profile.branch,
        year: profile.year,
        role: profile.role,
        passwordHash,
      },
    });

    await prisma.streak.create({
      data: {
        userId: user.id,
        currentStreak: profile.streak.current,
        longestStreak: profile.streak.longest,
        lastActiveDate: istDaysAgoString(profile.streak.lastActiveDaysAgo),
      },
    });

    const questionsByUser = rotate(questionRows, profileIndex * 7);
    const totalAttempts = Math.min(questionsByUser.length, 32);

    for (let i = 0; i < totalAttempts; i += 1) {
      const question = questionsByUser[i];
      const daysAgo = 34 - i;
      const scores = buildScores(profile, question.difficulty, question.type, i, totalAttempts);
      const overallScore = clamp(
        (scores.structuring + scores.assumptions + scores.quantReasoning + scores.communication + scores.creativity) / 5
      );
      const attemptDate = istNoonUtcDate(daysAgo);
      const answerText = makeAttemptText(question.title, question.type);
      const feedbackText = makeFeedback(scores);
      const modelAnswer = makeModelAnswer(question.type);
      const structuredAnswer =
        question.type === "GUESSTIMATE"
          ? {
              assumptions: [
                { label: "Customer base", value: "~20% of the addressable market uses this service." },
                { label: "Usage frequency", value: "Each unit is consumed once every 3 days." },
              ],
              steps: [
                "Segment the market into addressable groups.",
                "Estimate penetration and frequency.",
                "Multiply to get a daily volume range.",
              ],
              finalAnswer: "~2.5k units per day",
            }
          : null;

      await prisma.dailyAssignment.create({
        data: {
          userId: user.id,
          questionId: question.id,
          assignedDate: istDaysAgoString(daysAgo),
        },
      });

      await prisma.attempt.create({
        data: {
          userId: user.id,
          questionId: question.id,
          answerText,
          structuredAnswer: structuredAnswer ?? undefined,
          submittedAt: attemptDate,
          scores,
          overallScore,
          feedbackText,
          modelAnswer,
        },
      });

      await updateSkillProgress(user.id, scores);
    }
  }

  const count = await prisma.question.count();
  console.log(
    `Seeded. Questions in bank: ${count}. Logins: ${adminEmail}/${studentEmail}, ${demoEmails.join(", ")} (password123)`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
