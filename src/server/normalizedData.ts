import { prisma } from "./prisma";

const asDate = (value: unknown, fallback = new Date()) => {
  const date = value ? new Date(String(value)) : fallback;
  return Number.isNaN(date.getTime()) ? fallback : date;
};
const asNumber = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const unique = <T extends { id: string }>(items: T[]) => [...new Map(items.filter((item) => item?.id).map((item) => [item.id, item])).values()];

export async function syncNormalizedPortalData(data: any) {
  const learners = unique<any>(data.learners || []);
  const learnerIds = new Set(learners.map((learner) => learner.id));
  const fees = unique<any>(data.parent?.fees || []).filter((fee) => learnerIds.has(fee.learnerId));
  const feeIds = new Set(fees.map((fee) => fee.id));

  await prisma.paymentRecord.deleteMany();
  await prisma.feeRecord.deleteMany();
  await prisma.studentReport.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.studentGuardian.deleteMany();
  await prisma.student.deleteMany();
  await prisma.guardian.deleteMany();
  await prisma.schoolClass.deleteMany();
  await prisma.grade.deleteMany();
  await prisma.admissionApplication.deleteMany();
  await prisma.hostelRollCall.deleteMany();
  await prisma.communicationCampaign.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.assessmentRecord.deleteMany();

  await prisma.grade.createMany({ data: unique<any>(data.grades || []).map((grade) => ({ id: grade.id, name: String(grade.name || grade.id), code: grade.code || null })), skipDuplicates: true });
  await prisma.schoolClass.createMany({ data: unique<any>(data.classes || []).map((schoolClass) => ({ id: schoolClass.id, name: String(schoolClass.name || schoolClass.id), gradeId: schoolClass.gradeId || null, room: schoolClass.room || null, teacherName: schoolClass.teacherName || null, teacherEmail: schoolClass.teacherEmail || null })), skipDuplicates: true });
  await prisma.student.createMany({ data: learners.map((learner) => ({ id: learner.id, studentNumber: learner.studentNumber || null, firstName: String(learner.firstName || "Learner"), lastName: String(learner.lastName || ""), preferredName: learner.preferredName || null, dateOfBirth: learner.dateOfBirth ? asDate(learner.dateOfBirth) : null, identityNumber: learner.identityNumber || null, email: learner.email || null, phone: learner.phone || null, status: learner.status || "ACTIVE", medicalNotes: learner.medicalNotes || null, gradeId: learner.gradeId || null, classId: learner.classId || null })), skipDuplicates: true });

  const guardianLinks = learners.flatMap((learner) => (learner.guardians || []).map((link: any) => ({ ...link, learnerId: link.learnerId || learner.id }))).filter((link: any) => link.guardian?.id && learnerIds.has(link.learnerId));
  const guardians = unique<any>(guardianLinks.map((link: any) => link.guardian));
  await prisma.guardian.createMany({ data: guardians.map((guardian) => ({ id: guardian.id, email: guardian.email || null, name: String(guardian.name || "Guardian"), phone: guardian.phone || null })), skipDuplicates: true });
  await prisma.studentGuardian.createMany({ data: unique<any>(guardianLinks).map((link) => ({ id: link.id, studentId: link.learnerId, guardianId: link.guardian.id, relationship: link.relationshipType || null, isPrimary: Boolean(link.isPrimary), status: link.status || "VERIFIED", permissions: { viewFees: Boolean(link.viewFees), payFees: Boolean(link.payFees), viewReports: Boolean(link.viewReports), viewHomework: Boolean(link.viewHomework), receiveAnnouncements: Boolean(link.receiveAnnouncements), messageTeachers: Boolean(link.messageTeachers), authorisePickup: Boolean(link.authorisePickup), submitApplications: Boolean(link.submitApplications), bookAppointments: Boolean(link.bookAppointments), viewHostel: Boolean(link.viewHostel), applyHostel: Boolean(link.applyHostel), viewHostelBilling: Boolean(link.viewHostelBilling), submitHostelConcerns: Boolean(link.submitHostelConcerns), viewHostelMovement: Boolean(link.viewHostelMovement), applyTransport: Boolean(link.applyTransport) } })), skipDuplicates: true });

  await prisma.attendanceRecord.createMany({ data: unique<any>(data.parent?.attendance || []).filter((record) => learnerIds.has(record.learnerId)).map((record) => ({ id: record.id, studentId: record.learnerId, date: asDate(record.date), status: record.status || "PRESENT", note: record.note || null, capturedBy: record.capturedBy || null, submittedAt: record.submittedAt ? asDate(record.submittedAt) : null })), skipDuplicates: true });
  await prisma.feeRecord.createMany({ data: fees.map((fee) => ({ id: fee.id, studentId: fee.learnerId, term: fee.term || null, category: fee.category || null, amount: asNumber(fee.amount), paidAmount: asNumber(fee.paidAmount), dueDate: fee.dueDate ? asDate(fee.dueDate) : null, reference: fee.reference || null, status: fee.status || "UNPAID" })), skipDuplicates: true });
  await prisma.paymentRecord.createMany({ data: unique<any>(data.parent?.payments || []).filter((payment) => learnerIds.has(payment.learnerId)).map((payment) => ({ id: payment.id, studentId: payment.learnerId, feeId: feeIds.has(payment.feeId) ? payment.feeId : null, amount: asNumber(payment.amount), method: payment.method || null, reference: payment.reference || payment.receiptNumber || null, paidAt: payment.paidAt ? asDate(payment.paidAt) : null, status: payment.status || "PENDING_VERIFICATION" })), skipDuplicates: true });
  await prisma.studentReport.createMany({ data: unique<any>(data.parent?.reports || []).filter((report) => learnerIds.has(report.learnerId)).map((report) => ({ id: report.id, studentId: report.learnerId, term: report.term || null, average: report.average === undefined ? null : asNumber(report.average), publishedAt: report.publishedAt ? asDate(report.publishedAt) : null, comment: report.teacherComment || null, subjects: report.subjects || [] })), skipDuplicates: true });
  await prisma.admissionApplication.createMany({ data: unique<any>((data.applications?.forms || []).flatMap((form: any) => form.submissions || [])).map((application) => ({ id: application.id, reference: application.submissionReference || null, studentId: learnerIds.has(application.learnerId) ? application.learnerId : null, status: application.status || "SUBMITTED", submittedAt: application.submittedAt ? asDate(application.submittedAt) : null, channel: application.submissionChannel || null, payload: application })), skipDuplicates: true });
  await prisma.hostelRollCall.createMany({ data: unique<any>(data.hostel?.rollCalls || []).map((rollCall) => ({ id: rollCall.id, date: asDate(rollCall.date), buildingId: rollCall.buildingId || null, status: rollCall.status || null, presentCount: asNumber(rollCall.presentCount), absentCount: asNumber(rollCall.absentCount), capturedBy: rollCall.capturedBy || null })), skipDuplicates: true });
  await prisma.communicationCampaign.createMany({ data: unique<any>(data.communications?.campaigns || []).map((campaign) => ({ id: campaign.id, name: String(campaign.name || "Campaign"), channel: campaign.channel || null, status: campaign.status || null, scheduledAt: campaign.scheduledAt ? asDate(campaign.scheduledAt) : null, audience: campaign.audience || null, deliveryCount: asNumber(campaign.deliveryCount), deliveredCount: asNumber(campaign.deliveredCount), failedCount: asNumber(campaign.failedCount) })), skipDuplicates: true });
  await prisma.calendarEvent.createMany({ data: unique<any>(data.communications?.calendar || []).map((event) => ({ id: event.id, title: String(event.title || "School event"), startsAt: asDate(event.startsAt), endsAt: event.endsAt ? asDate(event.endsAt) : null, location: event.location || null, audience: event.audience || null })), skipDuplicates: true });
  await prisma.assessmentRecord.createMany({ data: unique<any>(data.teacherAssistant?.assessments || []).map((assessment) => ({ id: assessment.id, name: String(assessment.name || "Assessment"), subject: assessment.subject || null, type: assessment.assessmentType || assessment.type || null, classIds: assessment.classIds || [], gradeId: assessment.gradeId || null, totalMarks: assessment.totalMarks === undefined ? null : asNumber(assessment.totalMarks), dueAt: assessment.dueAt ? asDate(assessment.dueAt) : null, status: assessment.status || null, submissions: assessment.submissions || [] })), skipDuplicates: true });
}

export async function syncNormalizedOperationsData(data: any) {
  await prisma.inventoryMovement.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.requisitionRecord.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.storeProduct.deleteMany();

  await prisma.inventoryItem.createMany({ data: unique<any>(data.inventory?.items || []).map((item) => ({ id: item.id, name: String(item.name || "Inventory item"), sku: item.sku || null, type: item.type || null, tracking: item.tracking || null, reorderPoint: item.reorderPoint === undefined ? null : asNumber(item.reorderPoint), minStock: item.minStock === undefined ? null : asNumber(item.minStock), isActive: item.isActive !== false, categoryId: item.categoryId || null, unitId: item.unitId || null, payload: item })), skipDuplicates: true });
  await prisma.inventoryMovement.createMany({ data: unique<any>(data.inventory?.movements || []).map((movement) => ({ id: movement.id, itemId: movement.itemId || null, reference: movement.reference || null, type: movement.type || null, quantity: movement.quantity === undefined ? null : asNumber(movement.quantity), locationId: movement.locationId || null, reason: movement.reason || null, unitCost: movement.unitCost === undefined ? null : asNumber(movement.unitCost), occurredAt: asDate(movement.createdAt), payload: movement })), skipDuplicates: true });
  await prisma.requisitionRecord.createMany({ data: unique<any>(data.requisitions || []).map((requisition) => ({ id: requisition.id, reference: requisition.reference || null, title: String(requisition.title || "Requisition"), department: requisition.department || null, priority: requisition.priority || null, status: requisition.status || null, createdOn: asDate(requisition.createdAt), payload: requisition })), skipDuplicates: true });
  await prisma.supportTicket.createMany({ data: unique<any>(data.tickets || []).map((ticket) => ({ id: `operations-${ticket.id}`, title: String(ticket.title || "Support ticket"), category: ticket.category || null, priority: ticket.priority || null, status: ticket.status || null, assignee: ticket.assignee || null, createdOn: asDate(ticket.created || ticket.createdAt), payload: ticket })), skipDuplicates: true });
  await prisma.storeProduct.createMany({ data: unique<any>(data.store?.products || []).map((product) => ({ id: product.id, name: String(product.name || "Store product"), sku: product.sku || null, slug: product.slug || null, price: asNumber(product.basePrice), stock: asNumber(product.stockQuantity), isActive: product.isActive !== false, payload: product })), skipDuplicates: true });
}
