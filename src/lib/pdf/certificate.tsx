import "server-only";
import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Svg, Path, Circle, renderToBuffer } from "@react-pdf/renderer";

export interface CertificateData {
  fullName: string;
  certificateNumber: string;
  plantedAt: string; // already formatted (nl-NL)
  project: string;
  location: string | null;
  photoDataUri?: string | null;
  campaignName: string;
}

const C = { forest: "#0b2a1a", deep: "#06180f", lime: "#a3e635", mint: "#d9f99d", ink: "#0b1f14", muted: "#5b6b60", paper: "#fbfdf8" };

const s = StyleSheet.create({
  page: { backgroundColor: C.paper, fontFamily: "Helvetica", color: C.ink, flexDirection: "row" },
  side: { width: 210, backgroundColor: C.forest, padding: 32, justifyContent: "space-between" },
  brand: { color: "#fff", fontSize: 22, fontFamily: "Helvetica-Bold", letterSpacing: 3 },
  brandLime: { color: C.lime },
  slogan: { color: "#a7c4b0", fontSize: 10, marginTop: 6 },
  sideLabel: { color: "#a7c4b0", fontSize: 8, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 3 },
  sideValue: { color: "#fff", fontSize: 11, marginBottom: 14, fontFamily: "Helvetica-Bold" },
  main: { flex: 1, padding: 48, justifyContent: "space-between" },
  kicker: { fontSize: 10, letterSpacing: 4, color: "#166534", fontFamily: "Helvetica-Bold" },
  title: { fontSize: 38, fontFamily: "Helvetica-Bold", marginTop: 8, color: C.forest, letterSpacing: 1 },
  awarded: { fontSize: 12, color: C.muted, marginTop: 28 },
  name: { fontSize: 34, fontFamily: "Helvetica-Bold", marginTop: 8, color: C.ink },
  rule: { height: 3, width: 90, backgroundColor: C.lime, marginTop: 14, borderRadius: 2 },
  quote: { fontSize: 14, fontFamily: "Helvetica-Oblique", color: C.forest, marginTop: 20, maxWidth: 420, lineHeight: 1.4 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  small: { fontSize: 8, color: C.muted, lineHeight: 1.4 },
  photo: { width: 150, height: 105, objectFit: "cover", borderRadius: 8, borderWidth: 2, borderColor: C.lime },
  sig: { borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 4, width: 170, fontSize: 9, color: C.muted },
});

function TreeMark({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx="32" cy="32" r="31" fill={C.deep} />
      <Path d="M32 10 L48 34 H39 L50 48 H14 L25 34 H16 Z" fill={C.lime} />
      <Path d="M29 48 H35 V56 H29 Z" fill="#ffffff" />
    </Svg>
  );
}

function CertificateDoc(d: CertificateData) {
  return (
    <Document title={`Green Friday Certificate ${d.certificateNumber}`} author="Green Friday" subject="Certificate of Impact">
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.side}>
          <View>
            <TreeMark />
            <Text style={[s.brand, { marginTop: 18 }]}>
              GREEN <Text style={s.brandLime}>FRIDAY</Text>
            </Text>
            <Text style={s.slogan}>Skip the car. Plant a tree.</Text>
          </View>
          <View>
            <Text style={s.sideLabel}>Certificate no.</Text>
            <Text style={s.sideValue}>{d.certificateNumber}</Text>
            <Text style={s.sideLabel}>Planting date</Text>
            <Text style={s.sideValue}>{d.plantedAt}</Text>
            <Text style={s.sideLabel}>Planting project</Text>
            <Text style={s.sideValue}>{d.project}</Text>
            {d.location ? (
              <>
                <Text style={s.sideLabel}>Location</Text>
                <Text style={s.sideValue}>{d.location}</Text>
              </>
            ) : null}
          </View>
        </View>
        <View style={s.main}>
          <View>
            <Text style={s.kicker}>GREEN FRIDAY</Text>
            <Text style={s.title}>CERTIFICATE OF IMPACT</Text>
            <Text style={s.awarded}>This certificate is awarded to:</Text>
            <Text style={s.name}>{d.fullName}</Text>
            <View style={s.rule} />
            <Text style={s.quote}>&ldquo;For contributing to a greener future through sustainable travel.&rdquo;</Text>
          </View>
          <View style={s.footer}>
            <View>
              <Text style={s.sig}>Omer Ozdemir &amp; Bilal El Issati{"\n"}Founders, {d.campaignName}</Text>
              <Text style={[s.small, { marginTop: 10 }]}>
                One tree has been planted on behalf of the recipient after verification of the planting record.
              </Text>
            </View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop */}
            {d.photoDataUri ? <Image src={d.photoDataUri} style={s.photo} /> : null}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderCertificatePdf(data: CertificateData): Promise<Buffer> {
  return renderToBuffer(<CertificateDoc {...data} />);
}
