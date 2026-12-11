import { PDFParse } from 'pdf-parse';
import { GoogleGenAI, Type } from '@google/genai';
import { SKILL_CATALOG, normalizeSkillName } from '../utils/skillCatalog.ts';
import type { ExtractedProject, SkillCategory } from '../types/domain.ts';

export interface ResumeAnalysisResult {
  extractedText: string;
  pageCount: number;
  analysisMethod: 'gemini-ai' | 'rule-based-fallback' | 'scanned-pdf-unreadable';
  fallbackReason?: string;
  summary: string;
  extractedInfo: {
    name?: string;
    email?: string;
    phone?: string;
    links: string[];
    education: string[];
    experience: string[];
    projects: ExtractedProject[];
  };
  detectedSkills: Array<{
    name: string;
    category: SkillCategory;
    evidence: string;
  }>;
  improvementSuggestions: string[];
  missingProfileInfo: string[];
}

export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractDeterministicSkills(text: string): Array<{
  name: string;
  category: SkillCategory;
  evidence: string;
}> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const found = new Map<string, { name: string; category: SkillCategory; evidence: string }>();

  for (const item of SKILL_CATALOG) {
    const terms = [item.name, ...item.aliases];
    for (const term of terms) {
      // Special boundary handling for C, C++, Node.js, etc.
      const escaped = escapeRegExp(term);
      const pattern =
        term.length <= 2 || term.includes('+') || term.includes('.')
          ? new RegExp(`(^|[^a-zA-Z0-9_])${escaped}([^a-zA-Z0-9_]|$)`, 'i')
          : new RegExp(`\\b${escaped}\\b`, 'i');

      if (pattern.test(text)) {
        const evidenceLine =
          lines.find((line) => pattern.test(line)) || `Matched "${term}" in extracted resume text.`;
        found.set(item.normalizedName, {
          name: item.name,
          category: item.category,
          evidence: evidenceLine.slice(0, 180),
        });
        break;
      }
    }
  }

  return Array.from(found.values());
}

function extractRuleBasedEntities(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4}/);
  const links = Array.from(
    new Set(
      (text.match(/https?:\/\/[^\s,)]+|(?:github\.com|linkedin\.com)\/[^\s,)]+/gi) || []).map((l) =>
        l.startsWith('http') ? l : `https://${l}`
      )
    )
  ).slice(0, 8);

  const firstLine = lines.find(
    (l) => l.length >= 3 && l.length <= 48 && !l.includes('@') && !/resume|curriculum|vitae|http/i.test(l)
  );

  const education = lines
    .filter((l) =>
      /(b\.?tech|b\.?e\.?|m\.?tech|b\.?sc|m\.?sc|mca|bca|bachelor|master|university|institute|college|cgpa|gpa)/i.test(
        l
      )
    )
    .slice(0, 6);

  const experience = lines
    .filter((l) =>
      /(intern|engineer|developer|analyst|associate|trainee|experience|worked|developed|built|implemented)/i.test(l)
    )
    .slice(0, 8);

  const projectLines = lines.filter((l) =>
    /(project|platform|application|system|dashboard|portal|engine|api|built with|tech stack)/i.test(l)
  );
  const projects: ExtractedProject[] = projectLines.slice(0, 4).map((line, idx) => {
    const lineSkills = extractDeterministicSkills(line).map((s) => s.name);
    return {
      title: line.length > 65 ? `Project ${idx + 1}: ${line.slice(0, 60)}...` : line,
      description: line,
      technologies: lineSkills,
    };
  });

  return {
    name: firstLine,
    email: emailMatch?.[0],
    phone: phoneMatch?.[0]?.trim(),
    links,
    education,
    experience,
    projects,
  };
}

export async function analyzePdfResume(buffer: Buffer): Promise<ResumeAnalysisResult> {
  if (!isValidPdfBuffer(buffer)) {
    throw new Error('Invalid PDF file signature. Please upload an authentic PDF document.');
  }

  const parser = new PDFParse({ data: buffer });
  let extractedText = '';
  let pageCount = 1;
  try {
    const parsed = await parser.getText();
    extractedText = (parsed.text || '').replace(/\u0000/g, '').trim();
    pageCount = parsed.total || parsed.pages?.length || 1;
  } finally {
    await parser.destroy().catch(() => null);
  }

  if (extractedText.length < 30) {
    return {
      extractedText,
      pageCount,
      analysisMethod: 'scanned-pdf-unreadable',
      fallbackReason:
        'This PDF contains fewer than 30 extractable characters, indicating a scanned image-based PDF. Optical Character Recognition (OCR) is not enabled in this pipeline, so please upload a text-selectable PDF resume.',
      summary:
        'No extractable text layer was detected in this PDF. Upload a digitally exported PDF (e.g. from Google Docs, LaTeX, or Word) for skill extraction.',
      extractedInfo: {
        links: [],
        education: [],
        experience: [],
        projects: [],
      },
      detectedSkills: [],
      improvementSuggestions: [
        'Export your resume directly to PDF from a word processor or LaTeX so text remains machine-readable for ATS and skill analyzers.',
      ],
      missingProfileInfo: ['Extractable text content', 'Contact details', 'Technical skills', 'Projects'],
    };
  }

  const deterministicSkills = extractDeterministicSkills(extractedText);
  const deterministicInfo = extractRuleBasedEntities(extractedText);

  const missingProfileInfo: string[] = [];
  if (!deterministicInfo.email) missingProfileInfo.push('Email address');
  if (!deterministicInfo.phone) missingProfileInfo.push('Phone number');
  if (deterministicInfo.education.length === 0) missingProfileInfo.push('Education details');
  if (deterministicInfo.projects.length === 0) missingProfileInfo.push('Technical projects');
  if (!deterministicInfo.links.some((l) => /github/i.test(l))) {
    missingProfileInfo.push('GitHub profile link');
  }
  if (!deterministicInfo.links.some((l) => /linkedin/i.test(l))) {
    missingProfileInfo.push('LinkedIn profile link');
  }

  const ruleSuggestions: string[] = [];
  if (deterministicSkills.length < 5) {
    ruleSuggestions.push('Include a dedicated Technical Skills section categorizing languages, frameworks, and databases.');
  }
  if (deterministicInfo.projects.length === 0) {
    ruleSuggestions.push('Add 2-3 technical projects specifying the problem solved, architecture, and measurable outcomes.');
  }
  if (!deterministicInfo.links.some((l) => /github/i.test(l))) {
    ruleSuggestions.push('Include a verifiable GitHub repository link so recruiters can inspect real code samples.');
  }
  if (!/\d+%|\d+\+|\d+x/i.test(extractedText)) {
    ruleSuggestions.push('Quantify engineering impact in project or internship bullets (e.g., latency reduced, users served).');
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const isRealKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  if (isRealKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this extracted student resume text strictly based on facts present in the text. Do NOT invent skills, companies, or metrics that do not appear in the text.\n\nRESUME TEXT:\n${extractedText.slice(0, 14000)}`,
        config: {
          systemInstruction:
            'You are an accurate technical resume parser. Extract only verifiable facts from the provided resume text. Return valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              name: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              education: { type: Type.ARRAY, items: { type: Type.STRING } },
              experience: { type: Type.ARRAY, items: { type: Type.STRING } },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              additionalSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                  },
                },
              },
              improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const aiData = JSON.parse(rawJson);

      const mergedSkillMap = new Map<string, { name: string; category: SkillCategory; evidence: string }>();
      for (const s of deterministicSkills) {
        mergedSkillMap.set(s.name.toLowerCase(), s);
      }
      if (Array.isArray(aiData.additionalSkills)) {
        for (const item of aiData.additionalSkills) {
          if (!item?.name) continue;
          const norm = normalizeSkillName(String(item.name));
          // Only accept if normalized skill exists in catalog or appears literally in extractedText
          if (
            (norm.catalogEntry || extractedText.toLowerCase().includes(norm.normalizedName)) &&
            !mergedSkillMap.has(norm.normalizedName)
          ) {
            mergedSkillMap.set(norm.normalizedName, {
              name: norm.name,
              category: norm.category,
              evidence: String(item.evidence || `Identified in resume context for ${norm.name}`).slice(0, 180),
            });
          }
        }
      }

      return {
        extractedText,
        pageCount,
        analysisMethod: 'gemini-ai',
        summary:
          aiData.summary ||
          `Extracted ${mergedSkillMap.size} verified technical skills across ${pageCount} page(s).`,
        extractedInfo: {
          name: aiData.name || deterministicInfo.name,
          email: aiData.email || deterministicInfo.email,
          phone: aiData.phone || deterministicInfo.phone,
          links: deterministicInfo.links,
          education:
            Array.isArray(aiData.education) && aiData.education.length > 0
              ? aiData.education.slice(0, 6)
              : deterministicInfo.education,
          experience:
            Array.isArray(aiData.experience) && aiData.experience.length > 0
              ? aiData.experience.slice(0, 8)
              : deterministicInfo.experience,
          projects:
            Array.isArray(aiData.projects) && aiData.projects.length > 0
              ? aiData.projects.slice(0, 6)
              : deterministicInfo.projects,
        },
        detectedSkills: Array.from(mergedSkillMap.values()),
        improvementSuggestions:
          Array.isArray(aiData.improvementSuggestions) && aiData.improvementSuggestions.length > 0
            ? aiData.improvementSuggestions.slice(0, 5)
            : ruleSuggestions,
        missingProfileInfo,
      };
    } catch (aiErr) {
      return {
        extractedText,
        pageCount,
        analysisMethod: 'rule-based-fallback',
        fallbackReason: `Gemini AI analysis unavailable (${(aiErr as Error).message}). Completed using deterministic NLP keyword & section extraction.`,
        summary: `Deterministic parser extracted ${deterministicSkills.length} technical skills and ${deterministicInfo.projects.length} project line(s) across ${pageCount} page(s).`,
        extractedInfo: deterministicInfo,
        detectedSkills: deterministicSkills,
        improvementSuggestions: ruleSuggestions,
        missingProfileInfo,
      };
    }
  }

  return {
    extractedText,
    pageCount,
    analysisMethod: 'rule-based-fallback',
    fallbackReason:
      'GEMINI_API_KEY is not configured. Using transparent deterministic keyword and structural PDF extraction.',
    summary: `Rule-based parser extracted ${deterministicSkills.length} technical skills across ${pageCount} page(s) of readable text.`,
    extractedInfo: deterministicInfo,
    detectedSkills: deterministicSkills,
    improvementSuggestions: ruleSuggestions,
    missingProfileInfo,
  };
}
