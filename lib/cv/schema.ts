import { z } from "zod";

export const stableIdSchema = z
  .string()
  .regex(
    /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
    "Expected a lowercase kebab-case identifier",
  );
const text = z
  .string()
  .min(1)
  .refine((value) => value.trim().length > 0, {
    message: "Expected nonblank text",
  });
export const monthSchema = z
  .string()
  .regex(
    /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/,
    "Expected YYYY-MM with a nonzero year and real month",
  );
export const calendarDate = z
  .string()
  .regex(
    /^(?!0000)\d{4}-(0[1-9]|1[0-2])-\d{2}$/,
    "Expected YYYY-MM-DD with a nonzero year",
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Expected a real calendar date (YYYY-MM-DD)");

export function isPublicUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !/(^|\.)(wa\.me|whatsapp\.com)$/.test(url.hostname)
    );
  } catch {
    return false;
  }
}

const publicUrl = z
  .string()
  .url()
  .refine(isPublicUrl, "Expected a public HTTPS URL");
// A reviewed projection of an explicitly selected, approved course.
// Keep it inside the canonical CV hash, independent of later course edits.
const selectedCourse = z.strictObject({
  id: stableIdSchema,
  title: text,
  provider: text,
  completedAt: calendarDate,
  certificateUrl: publicUrl,
});
export const cvMetaSchema = z.strictObject({
  selectedCourses: z.array(selectedCourse).min(1).optional(),
  schemaVersion: z.literal(1),
  slug: stableIdSchema.optional(),
  name: text,
  headline: text,
  location: text.optional(),
  email: z.email().optional(),
  siteUrl: publicUrl.optional(),
  sourceLocale: z.enum(["pt-BR", "it-IT", "en-US"]),
  updatedAt: calendarDate,
  availability: text.optional(),
  links: z.array(z.strictObject({ label: text, url: publicUrl })),
  seo: z.strictObject({ title: text, description: text }),
});

export const employmentSchema = z
  .strictObject({
    company: text,
    role: text,
    start: monthSchema,
    end: z.union([monthSchema, z.literal("Present")]),
    location: text.optional(),
  })
  .refine((value) => value.end === "Present" || value.end >= value.start, {
    path: ["end"],
    message: "Employment end must not precede start",
  });

export const cvSectionSchema = z.strictObject({
  id: stableIdSchema,
  title: text,
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  markdown: z.string(),
  plainText: z.string(),
  order: z.number().int().nonnegative(),
});
const groupSchema = cvSectionSchema.pick({
  id: true,
  title: true,
  markdown: true,
  plainText: true,
});
export const experienceSchema = employmentSchema.safeExtend({
  id: stableIdSchema,
  markdown: text,
  plainText: text,
});
export const cvContentSchema = z.strictObject({
  meta: cvMetaSchema,
  sections: z.array(cvSectionSchema).min(1),
  experiences: z.array(experienceSchema),
  skills: z.array(groupSchema),
  projects: z.array(groupSchema),
});
export const cvDocumentSchema = cvContentSchema.extend({
  contentHash: z.string().regex(/^[a-f0-9]{64}$/),
});

export type CvMeta = z.infer<typeof cvMetaSchema>;
export type CvSection = z.infer<typeof cvSectionSchema>;
export type CvContent = z.infer<typeof cvContentSchema>;
export type CvDocument = z.infer<typeof cvDocumentSchema>;

export function cvJsonSchema() {
  return {
    ...z.toJSONSchema(cvDocumentSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:cv:1",
    title: "Normalized canonical CV v1",
    description:
      "Structural contract. The canonical validator additionally enforces calendar dates, employment chronology, stable section hierarchy, uniqueness, safe URLs, privacy and the normalized SHA-256. This schema grants no publication approval.",
  };
}
