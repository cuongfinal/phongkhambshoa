/**
 * Dữ liệu mẫu để thử ứng dụng. Chỉ chạy trên database rỗng (dev):
 *   npm run db:seed
 */
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { addDaysISO, normalizeSearch, todayISO } from "../src/lib/format";

config({ path: ".env.local" });
config();

const { patients, medicines, patientMedications, followUps, visits, vitalSigns } = schema;

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  const db = drizzle(client, { schema });
  try {
    const existing = await db.select({ id: patients.id }).from(patients).limit(1);
    if (existing.length && !process.argv.includes("--force")) {
      console.log("[seed] Database đã có dữ liệu — bỏ qua (dùng --force để vẫn chạy).");
      return;
    }
    const today = todayISO();

    const meds = await db
      .insert(medicines)
      .values(
        [
          { name: "Amlodipin", activeIngredient: "Amlodipine", strength: "5mg", dosageForm: "Viên nén", unit: "viên", usageNotes: "1 viên/ngày, buổi sáng" },
          { name: "Metformin", activeIngredient: "Metformin HCl", strength: "500mg", dosageForm: "Viên nén", unit: "viên", usageNotes: "2 lần/ngày, sau ăn" },
          { name: "Atorvastatin", activeIngredient: "Atorvastatin", strength: "20mg", dosageForm: "Viên nén", unit: "viên", usageNotes: "1 viên buổi tối" },
          { name: "Losartan", activeIngredient: "Losartan kali", strength: "50mg", dosageForm: "Viên nén", unit: "viên", usageNotes: "1 viên/ngày" },
          { name: "Paracetamol", activeIngredient: "Paracetamol", strength: "500mg", dosageForm: "Viên nén", unit: "viên", usageNotes: "Khi sốt/đau, cách 4–6 giờ" },
          { name: "Omeprazol", activeIngredient: "Omeprazole", strength: "20mg", dosageForm: "Viên nang", unit: "viên", usageNotes: "Trước ăn sáng 30 phút" },
        ].map((m) => ({ ...m, searchText: normalizeSearch(`${m.name} ${m.activeIngredient} ${m.strength}`) })),
      )
      .returning({ id: medicines.id });

    const people = await db
      .insert(patients)
      .values(
        [
          { fullName: "Nguyễn Văn An", gender: "nam" as const, dateOfBirth: "1958-03-12", phone: "0903123456", address: "Q.1, TP.HCM", medicalHistory: "Tăng huyết áp 10 năm", allergies: "Penicillin" },
          { fullName: "Trần Thị Bích", gender: "nu" as const, dateOfBirth: "1967-11-02", phone: "0912345678", address: "Q.3, TP.HCM", medicalHistory: "Đái tháo đường type 2" },
          { fullName: "Lê Hoàng Minh", gender: "nam" as const, dateOfBirth: "1980-07-25", phone: "0987654321", address: "Thủ Đức, TP.HCM" },
          { fullName: "Phạm Thu Hà", gender: "nu" as const, dateOfBirth: "1990-01-30", phone: "0938111222", medicalHistory: "Viêm dạ dày" },
        ].map((p) => ({ ...p, searchText: normalizeSearch(`${p.fullName} ${p.phone}`) })),
      )
      .returning({ id: patients.id });

    await db.insert(patientMedications).values([
      { patientId: people[0].id, medicineId: meds[0].id, dosage: "1 viên", frequency: "1 lần/ngày", instructions: "Buổi sáng", startDate: addDaysISO(today, -120) },
      { patientId: people[0].id, medicineId: meds[2].id, dosage: "1 viên", frequency: "Mỗi tối", startDate: addDaysISO(today, -60) },
      { patientId: people[1].id, medicineId: meds[1].id, dosage: "1 viên", frequency: "2 lần/ngày", instructions: "Sau ăn", startDate: addDaysISO(today, -200) },
      { patientId: people[3].id, medicineId: meds[5].id, dosage: "1 viên", frequency: "1 lần/ngày", instructions: "Trước ăn sáng 30 phút", startDate: addDaysISO(today, -10), endDate: addDaysISO(today, 18) },
    ]);

    await db.insert(followUps).values([
      { patientId: people[0].id, scheduledDate: today, scheduledTime: "08:30", reason: "Đo huyết áp, chỉnh liều" },
      { patientId: people[1].id, scheduledDate: addDaysISO(today, 3), scheduledTime: "09:00", reason: "Xét nghiệm HbA1c" },
      { patientId: people[2].id, scheduledDate: addDaysISO(today, -2), reason: "Tái khám sau điều trị" },
      { patientId: people[3].id, scheduledDate: addDaysISO(today, 14), reason: "Đánh giá triệu chứng dạ dày" },
      { patientId: people[0].id, scheduledDate: addDaysISO(today, -30), status: "da_kham" as const, reason: "Khám định kỳ" },
    ]);

    // Blood pressure trend for the hypertensive patient, one reading a month.
    const bp = [
      [158, 96, 84, 68.5], [152, 94, 82, 68.2], [148, 92, 80, 67.9], [144, 90, 78, 67.5],
      [139, 88, 76, 67.0], [136, 86, 76, 66.8], [132, 84, 74, 66.4],
    ];
    await db.insert(vitalSigns).values(
      bp.map(([systolic, diastolic, pulse, weight], i) => ({
        patientId: people[0].id,
        measuredOn: addDaysISO(today, -30 * (bp.length - i) - 30),
        systolic,
        diastolic,
        pulse,
        weight,
        height: 165,
      })),
    );

    const [v] = await db
      .insert(visits)
      .values({
        patientId: people[0].id,
        visitDate: addDaysISO(today, -30),
        reason: "Tái khám định kỳ tăng huyết áp",
        examination: "Tỉnh, tiếp xúc tốt. Tim đều, phổi trong.",
        icdCode: "I10",
        diagnosis: "Tăng huyết áp vô căn (nguyên phát)",
        treatment: "Tiếp tục Amlodipin, thêm Atorvastatin",
        advice: "Ăn nhạt, hạn chế muối, đường, dầu mỡ.\nTập thể dục nhẹ 30 phút mỗi ngày.",
        prescription: [
          { patientMedicationId: 0, name: "Amlodipin", strength: "5mg", activeIngredient: "Amlodipine", dosageForm: "Viên nén", unit: "viên", dosage: "1 viên", frequency: "1 lần/ngày", instructions: "Buổi sáng", quantity: "30 viên", notes: null },
        ],
      })
      .returning({ id: visits.id });
    await db.insert(vitalSigns).values({
      patientId: people[0].id,
      visitId: v.id,
      measuredOn: addDaysISO(today, -30),
      systolic: 134,
      diastolic: 85,
      pulse: 75,
      temperature: 36.7,
      weight: 66.6,
      height: 165,
    });

    console.log("[seed] Đã tạo dữ liệu mẫu.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
