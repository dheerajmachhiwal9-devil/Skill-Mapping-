import { SKILL_CATALOG, normalizeSkillName } from '../utils/skillCatalog.ts';
import type {
  IndustryRoleRecord,
  LearningRoadmapRecord,
  ProficiencyLevel,
  RoadmapStep,
  SkillGapAnalysisRecord,
  SkillRecord,
} from '../types/domain.ts';

const PROFICIENCY_MULTIPLIER: Record<ProficiencyLevel, number> = {
  Beginner: 0.65,
  Intermediate: 0.85,
  Advanced: 1.0,
};

export function computeSkillGap(
  userId: string,
  studentSkills: SkillRecord[],
  role: IndustryRoleRecord
): Omit<SkillGapAnalysisRecord, 'id' | 'createdAt'> {
  const skillMap = new Map<string, SkillRecord>();
  for (const s of studentSkills) {
    skillMap.set(s.normalizedName, s);
  }

  const matchedSkills: SkillGapAnalysisRecord['matchedSkills'] = [];
  const missingSkills: SkillGapAnalysisRecord['missingSkills'] = [];

  let totalWeight = 0;
  let matchedWeight = 0;
  let proficiencyWeightedScore = 0;

  for (const req of role.requiredSkills) {
    totalWeight += req.weight;
    const norm = normalizeSkillName(req.name).normalizedName;
    const owned = skillMap.get(norm);

    if (owned) {
      matchedWeight += req.weight;
      proficiencyWeightedScore += req.weight * PROFICIENCY_MULTIPLIER[owned.proficiency];
      matchedSkills.push({
        name: req.name,
        category: req.category,
        proficiency: owned.proficiency,
        weight: req.weight,
        importance: req.importance,
      });
    } else {
      missingSkills.push({
        name: req.name,
        category: req.category,
        weight: req.weight,
        importance: req.importance,
        priorityRank: 0,
      });
    }
  }

  // Sort missing skills by importance weight descending
  missingSkills.sort((a, b) => b.weight - a.weight);
  missingSkills.forEach((m, idx) => {
    m.priorityRank = idx + 1;
  });

  const matchedPreferredSkills = role.preferredSkills.filter((pref) =>
    skillMap.has(normalizeSkillName(pref).normalizedName)
  );

  const totalReqCount = role.requiredSkills.length || 1;
  const unweightedMatchPercent = Math.round((matchedSkills.length / totalReqCount) * 100);
  const weightedMatchPercent = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
  const proficiencyAdjustedPercent =
    totalWeight > 0 ? Math.round((proficiencyWeightedScore / totalWeight) * 100) : 0;

  const recommendedNextSteps: string[] = [];
  if (missingSkills.length > 0) {
    const topMissing = missingSkills.slice(0, 3).map((m) => m.name);
    recommendedNextSteps.push(
      `Prioritize missing ${missingSkills[0].importance.toLowerCase()} skills first: ${topMissing.join(', ')}.`
    );
  }
  const beginnerMatched = matchedSkills.filter((m) => m.proficiency === 'Beginner' && m.weight >= 4);
  if (beginnerMatched.length > 0) {
    recommendedNextSteps.push(
      `Deepen core matched skills currently at Beginner level (${beginnerMatched.map((b) => b.name).join(', ')}) through applied projects.`
    );
  }
  if (missingSkills.length === 0) {
    recommendedNextSteps.push(
      `All core required skills for ${role.title} are present. Focus on preferred skills (${role.preferredSkills.join(', ')}) and production portfolio projects.`
    );
  }

  const formulaExplanation = `Unweighted Match = (${matchedSkills.length} matched / ${totalReqCount} required skills) × 100 = ${unweightedMatchPercent}%. Weighted Match = (${matchedWeight} matched weight / ${totalWeight} total role weight) × 100 = ${weightedMatchPercent}%. Proficiency-Adjusted Index applies 0.65× (Beginner), 0.85× (Intermediate), and 1.0× (Advanced) multipliers.`;

  const readinessDisclaimer =
    'Skill Match Percentage measures syllabus and technical keyword alignment against defined role requirements. It does not guarantee hiring or interview outcomes, which also depend on problem-solving, communication, and project depth.';

  return {
    userId,
    roleId: role.id,
    roleTitle: role.title,
    unweightedMatchPercent,
    weightedMatchPercent,
    proficiencyAdjustedPercent,
    matchedSkills,
    missingSkills,
    matchedPreferredSkills,
    formulaExplanation,
    readinessDisclaimer,
    recommendedNextSteps,
  };
}

export function buildPersonalizedRoadmap(
  userId: string,
  role: IndustryRoleRecord,
  analysis: Omit<SkillGapAnalysisRecord, 'id' | 'createdAt'>,
  existingRoadmap?: LearningRoadmapRecord | null
): Omit<LearningRoadmapRecord, 'id' | 'createdAt' | 'updatedAt'> {
  const existingCompletion = new Map<string, { completed: boolean; completedAt?: string }>();
  if (existingRoadmap) {
    for (const step of existingRoadmap.steps) {
      existingCompletion.set(`${step.skillName.toLowerCase()}::${step.title.toLowerCase()}`, {
        completed: step.completed,
        completedAt: step.completedAt,
      });
    }
  }

  const steps: RoadmapStep[] = [];
  let order = 1;

  // Build progressive modules for each missing skill ordered by priority
  for (const missing of analysis.missingSkills) {
    const norm = normalizeSkillName(missing.name);
    const catalogEntry = SKILL_CATALOG.find((c) => c.normalizedName === norm.normalizedName);

    if (catalogEntry && catalogEntry.learningTrack.length > 0) {
      for (const track of catalogEntry.learningTrack) {
        const key = `${missing.name.toLowerCase()}::${track.title.toLowerCase()}`;
        const prev = existingCompletion.get(key);
        steps.push({
          id: `step-${order}-${norm.normalizedName}`,
          order,
          skillName: missing.name,
          title: track.title,
          level: track.level,
          priority: missing.importance,
          estimatedHours: track.estimatedHours,
          weeklyTarget: `Week ${Math.ceil(order / 2)} · ${track.estimatedHours} hrs estimated`,
          description: track.description,
          resourceTitle: track.resourceTitle,
          resourceUrl: track.resourceUrl,
          completed: prev?.completed ?? false,
          completedAt: prev?.completedAt,
        });
        order += 1;
      }
    } else {
      const title = `${missing.name} Core Fundamentals & Applied Practice`;
      const key = `${missing.name.toLowerCase()}::${title.toLowerCase()}`;
      const prev = existingCompletion.get(key);
      steps.push({
        id: `step-${order}-${norm.normalizedName}`,
        order,
        skillName: missing.name,
        title,
        level: 'Beginner',
        priority: missing.importance,
        estimatedHours: 12,
        weeklyTarget: `Week ${Math.ceil(order / 2)} · 12 hrs estimated`,
        description: `Learn core concepts, idioms, and build a small hands-on module using ${missing.name}.`,
        resourceTitle: `Official Documentation & Practice for ${missing.name}`,
        resourceUrl: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(missing.name)}`,
        completed: prev?.completed ?? false,
        completedAt: prev?.completedAt,
      });
      order += 1;
    }
  }

  // Always include a capstone integration step for the target role
  const capstoneTitle = `${role.title} Capstone Integration Project`;
  const capKey = `${role.title.toLowerCase()}::${capstoneTitle.toLowerCase()}`;
  const prevCap = existingCompletion.get(capKey);
  steps.push({
    id: `step-${order}-capstone`,
    order,
    skillName: role.title,
    title: capstoneTitle,
    level: 'Advanced',
    priority: 'High',
    estimatedHours: 24,
    weeklyTarget: `Week ${Math.ceil(order / 2)} · 24 hrs estimated`,
    description: `Combine your matched and newly learned skills into a documented, Git-hosted project tailored for ${role.title} reviews.`,
    resourceTitle: 'GitHub Portfolio & Documentation Guide',
    resourceUrl: 'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes',
    completed: prevCap?.completed ?? false,
    completedAt: prevCap?.completedAt,
  });

  const totalEstimatedHours = steps.reduce((acc, s) => acc + s.estimatedHours, 0);
  const completedCount = steps.filter((s) => s.completed).length;
  const progressPercent = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  return {
    userId,
    roleId: role.id,
    roleTitle: role.title,
    totalEstimatedHours,
    durationDisclaimer:
      'All durations are approximate self-paced estimates based on typical beginner-to-project study time, not guaranteed completion timelines.',
    steps,
    progressPercent,
  };
}
