import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { TailorResult } from "@/lib/types";

const ASCII_PRINTABLE = /[^\x09\x0A\x20-\x7E]/g;

function sanitize(value: string): string {
  return value.replace(ASCII_PRINTABLE, "").trim();
}

function sanitizeList(values: string[]): string[] {
  return values.map(sanitize).filter((v) => v.length > 0);
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.15,
    color: "#000000",
    paddingTop: 30,
    paddingBottom: 30,
    paddingHorizontal: 40,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
    marginBottom: 2,
  },
  contact: {
    fontSize: 9,
    color: "#333333",
    marginBottom: 8,
  },
  sectionHeader: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginTop: 8,
    marginBottom: 3,
    paddingBottom: 2,
    borderBottomWidth: 0.75,
    borderBottomColor: "#000000",
  },
  body: {
    fontSize: 10,
  },
  skillsLine: {
    fontSize: 10,
  },
  role: {
    marginBottom: 5,
  },
  roleHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  roleTitle: {
    width: "76%",
    paddingRight: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
  },
  roleDates: {
    width: "24%",
    fontSize: 9,
    textAlign: "right",
  },
  bullet: {
    fontSize: 10,
    marginLeft: 10,
  },
  eduRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 1,
  },
  eduText: {
    width: "76%",
    paddingRight: 8,
    fontSize: 10,
  },
  certificationsLine: {
    fontSize: 10,
  },
});

type ResumeDocumentProps = {
  result: TailorResult;
};

export default function ResumeDocument({ result }: ResumeDocumentProps) {
  const name = sanitize(result.name);
  const contact = sanitize(result.contact);
  const summary = sanitize(result.summary);
  const skills = sanitizeList(result.skills);
  const experience = result.experience.map((role) => ({
    title: sanitize(role.title),
    company: sanitize(role.company),
    dates: sanitize(role.dates),
    bullets: sanitizeList(role.bullets),
  }));
  const education = result.education.map((edu) => ({
    degree: sanitize(edu.degree),
    school: sanitize(edu.school),
    dates: sanitize(edu.dates),
  }));
  const certifications = sanitizeList(result.certifications);

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {name.length > 0 && <Text style={styles.name}>{name}</Text>}
        {contact.length > 0 && <Text style={styles.contact}>{contact}</Text>}

        {summary.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Summary</Text>
            <Text style={styles.body}>{summary}</Text>
          </View>
        )}

        {skills.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Skills</Text>
            <Text style={styles.skillsLine}>{skills.join("  |  ")}</Text>
          </View>
        )}

        {experience.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Experience</Text>
            {experience.map((role, i) => (
              <View key={i} style={styles.role} wrap={false}>
                <View style={styles.roleHeaderRow}>
                  <Text style={styles.roleTitle}>
                    {role.title}
                    {role.company.length > 0 ? ` - ${role.company}` : ""}
                  </Text>
                  <Text style={styles.roleDates}>{role.dates}</Text>
                </View>
                {role.bullets.map((bullet, j) => (
                  <Text key={j} style={styles.bullet}>
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {education.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Education</Text>
            {education.map((edu, i) => (
              <View key={i} style={styles.eduRow}>
                <Text style={styles.eduText}>
                  {edu.degree}
                  {edu.school.length > 0 ? ` - ${edu.school}` : ""}
                </Text>
                <Text style={styles.roleDates}>{edu.dates}</Text>
              </View>
            ))}
          </View>
        )}

        {certifications.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Certifications</Text>
            <Text style={styles.certificationsLine}>{certifications.join("  |  ")}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}
