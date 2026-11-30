import { Alert, Card, Tag } from 'antd'
import { ExclamationCircleFilled } from '@ant-design/icons'
import type { ClinicalRecord } from './types'
import {
  evaluateSymptomStatus,
  EDEMA_ACTIVE_KEYWORDS,
  EDEMA_RESOLVED_KEYWORDS,
  COUGH_ACTIVE_KEYWORDS,
  COUGH_RESOLVED_KEYWORDS,
  MYALGIA_ACTIVE_KEYWORDS,
  MYALGIA_RESOLVED_KEYWORDS,
  HYPO_ACTIVE_KEYWORDS,
  HYPO_RESOLVED_KEYWORDS,
} from './symptom-evaluator'

export const allergyText = {
  UNKNOWN: 'Chưa xác minh',
  REPORTED: 'Đã ghi nhận dị ứng',
  NONE_REPORTED: 'Đã hỏi, chưa ghi nhận dị ứng',
}

export function PatientContext({ record }: { record: ClinicalRecord }) {
  const active = record.orders.filter((o) => o.status === 'ACTIVE')
  const weight = record.weights[0]
  const formatNum = (v: any) => (isNaN(Number(v)) ? v : Number(v).toString())

  // Dược cảnh giác chủ động (Active Pharmacovigilance)
  const allNotesText = (record.progressNotes || []).map((p) => p.body.toLowerCase()).join(' ')
  const isTakingAmlo = active.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('amlo') || n.includes('amlor')
  })
  const isTakingAcei = active.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('enalapril') || n.includes('renitec')
  })
  const isTakingStatin = active.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('atorvastatin') || n.includes('lipitor')
  })
  const isTakingGliclazide = active.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('gliclazid') || n.includes('diamicron')
  })
  const isTakingAntidiabetic = active.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('gliclazid') || n.includes('diamicron') || n.includes('metformin') || n.includes('glucophage') || n.includes('insulin')
  })

  const latestGlucoseObs = (record.observations || []).find(
    (o) => o.kind === 'GLUCOSE' || o.kind.toLowerCase().includes('đường huyết') || o.kind.toLowerCase().includes('glucose')
  )
  const glucoseVal = latestGlucoseObs ? Number(latestGlucoseObs.value) : null
  const isLowGlucose = glucoseVal !== null && glucoseVal <= 3.9
  const hasHypoNotes = evaluateSymptomStatus(record.progressNotes, HYPO_ACTIVE_KEYWORDS, HYPO_RESOLVED_KEYWORDS)
  const hasGliclazideHypo = isTakingGliclazide && (isLowGlucose || hasHypoNotes)

  const hasDiabetesDiagnosis = (record.diagnoses || []).some(
    (d) => d.code.startsWith('E10') || d.code.startsWith('E11') || d.code.startsWith('E14') || d.name.toLowerCase().includes('đái tháo đường')
  ) || (record.patient.conditions || []).some(
    (c) => c.code.startsWith('E10') || c.code.startsWith('E11') || c.code.startsWith('E14') || c.name.toLowerCase().includes('đái tháo đường')
  )
  const hasNoDiabetesWarning = isTakingAntidiabetic && !hasDiabetesDiagnosis

  const hasEdema = evaluateSymptomStatus(record.progressNotes, EDEMA_ACTIVE_KEYWORDS, EDEMA_RESOLVED_KEYWORDS)
  const hasCough = evaluateSymptomStatus(record.progressNotes, COUGH_ACTIVE_KEYWORDS, COUGH_RESOLVED_KEYWORDS)
  const hasMyalgia = evaluateSymptomStatus(record.progressNotes, MYALGIA_ACTIVE_KEYWORDS, MYALGIA_RESOLVED_KEYWORDS)

  const initialWeight = record.weights.length > 0 ? Number(record.weights[record.weights.length - 1].kilograms) : null
  const currentWeight = record.weights.length > 0 ? Number(record.weights[0].kilograms) : null
  const weightGain = initialWeight && currentWeight ? Number((currentWeight - initialWeight).toFixed(1)) : 0
  const hasWeightGainAmlo = isTakingAmlo && weightGain >= 2

  const hasAmloEdema = isTakingAmlo && (hasEdema || hasWeightGainAmlo)
  const hasAceiCough = isTakingAcei && hasCough
  const hasStatinMyo = isTakingStatin && hasMyalgia

  return (
    <Card size="small" title="Ngữ cảnh bệnh nhân">
      <dl className="ward-context">
        <dt>Chẩn đoán</dt>
        <dd>{record.diagnoses.map((d) => d.code + ' · ' + d.name).join(', ') || 'Chưa ghi nhận'}</dd>
        <dt>Bệnh nền</dt>
        <dd>{record.patient.conditions.map((c) => c.name).join(', ') || 'Chưa ghi nhận'}</dd>
        <dt>Dị ứng</dt>
        <dd>
          <Tag color={record.allergyStatus === 'REPORTED' ? 'red' : record.allergyStatus === 'UNKNOWN' ? 'orange' : 'green'}>
            {allergyText[record.allergyStatus]}
          </Tag>
          {record.allergens.map((a) => a.name).join(', ')}
        </dd>
        <dt>Cân nặng gần nhất</dt>
        <dd>
          {weight ? (
            <span>
              <strong>{formatNum(weight.kilograms)} kg</strong> · {new Date(weight.measuredAt).toLocaleString('vi-VN')}
              {weightGain >= 2 && (
                <Tag color="red" style={{ marginLeft: 6 }}>
                  +{weightGain}kg (Tăng so với nhập viện)
                </Tag>
              )}
            </span>
          ) : (
            'Chưa đo'
          )}
        </dd>
        <dt>Thuốc đang dùng trong đợt</dt>
        <dd>
          {active.length ? (
            <ul>
              {active.map((o) => (
                <li key={o.id}>
                  {o.medication.name} · {o.dose} {o.doseUnit === 'ML' ? 'mL' : 'viên'}/lần
                </li>
              ))}
            </ul>
          ) : (
            'Chưa có y lệnh hiệu lực'
          )}
        </dd>
      </dl>

      {/* Cảnh báo Dược cảnh giác phát hiện tức thời */}
      {(hasAmloEdema || hasAceiCough || hasStatinMyo || hasGliclazideHypo || hasNoDiabetesWarning) && (
        <div style={{ marginTop: 12 }}>
          {hasGliclazideHypo && (
            <Alert
              type="error"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#dc2626' }} />}
              message={<strong style={{ fontSize: 13 }}>🚨 Dược cảnh giác: Nguy cơ Hạ đường huyết nặng do Gliclazid (Diamicron)</strong>}
              description={
                <div style={{ fontSize: 12.5 }}>
                  {isLowGlucose && (
                    <div>• Glucose máu đo gần nhất: <strong>{glucoseVal} mmol/L</strong> (≤ 3.9 mmol/L - Ngưỡng hạ đường huyết cấp độ 1).</div>
                  )}
                  {hasHypoNotes && <div>• Ghi nhận triệu chứng tụt đường huyết / vã mồ hôi / run tay trong diễn biến bệnh.</div>}
                  <div style={{ marginTop: 4, color: '#b91c1c', fontWeight: 600 }}>
                    👉 Khuyến cáo bác sĩ: Gliclazid kích thích bài tiết insulin không phụ thuộc mức glucose máu. Nguy cơ cao hôn mê hạ đường huyết! Cần tạm hoãn/ngưng Gliclazid, xử trí bù 15-20g carbohydrate nhanh (uống nước đường) và kiểm tra lại glucose máu sau 15–30 phút.
                  </div>
                </div>
              }
              style={{ borderRadius: 8, marginBottom: 8, background: '#fef2f2', border: '1px solid #fecaca' }}
            />
          )}

          {hasNoDiabetesWarning && (
            <Alert
              type="warning"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#d97706' }} />}
              message={<strong style={{ fontSize: 13 }}>⚠️ Cảnh báo chỉ định: Dùng thuốc hạ đường huyết khi chưa có chẩn đoán ĐTĐ</strong>}
              description={
                <div style={{ fontSize: 12.5, color: '#b45309' }}>
                  Y lệnh có thuốc hạ đường huyết nhưng hồ sơ chỉ ghi nhận chẩn đoán: <em>{record.diagnoses.map(d => d.name).join(', ') || 'Chưa ghi nhận'}</em>. Khuyến cáo bổ sung mã chẩn đoán Đái tháo đường (E11) hoặc rà soát lại chỉ định kê đơn.
                </div>
              }
              style={{ borderRadius: 8, marginBottom: 8, background: '#fffbeb', border: '1px solid #fde68a' }}
            />
          )}

          {hasAmloEdema && (
            <Alert
              type="error"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#dc2626' }} />}
              message={<strong style={{ fontSize: 13 }}>🚨 Dược cảnh giác: Nghi ngờ ADR Phù ngoại vi do Amlodipine</strong>}
              description={
                <div style={{ fontSize: 12.5 }}>
                  {hasEdema && <div>• Ghi nhận triệu chứng phù/sưng chân trong diễn biến bệnh.</div>}
                  {hasWeightGainAmlo && <div>• Cân nặng tăng <strong>+{weightGain} kg</strong> nghi ngờ tích dịch do thuốc chẹn Calci.</div>}
                  <div style={{ marginTop: 4, color: '#b91c1c', fontWeight: 600 }}>
                    👉 Khuyến cáo bác sĩ: Xem xét giảm liều Amlodipine (2.5mg - 5mg) hoặc chuyển đổi nhóm thuốc trước khi xác nhận đơn.
                  </div>
                </div>
              }
              style={{ borderRadius: 8, marginBottom: 8, background: '#fef2f2', border: '1px solid #fecaca' }}
            />
          )}

          {hasAceiCough && (
            <Alert
              type="warning"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#d97706' }} />}
              message={<strong style={{ fontSize: 13 }}>⚠️ Dược cảnh giác: Nghi ngờ ADR Ho khan do Enalapril</strong>}
              description={
                <div style={{ fontSize: 12.5, color: '#b45309' }}>
                  Ghi nhận ho khan kéo dài trong diễn biến điều trị. Khuyến cáo đổi sang nhóm Chẹn thụ thể ARB (Losartan / Cozaar).
                </div>
              }
              style={{ borderRadius: 8, marginBottom: 8, background: '#fffbeb', border: '1px solid #fde68a' }}
            />
          )}

          {hasStatinMyo && (
            <Alert
              type="warning"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#d97706' }} />}
              message={<strong style={{ fontSize: 13 }}>⚠️ Dược cảnh giác: Nghi ngờ ADR Đau mỏi cơ do Atorvastatin</strong>}
              description={
                <div style={{ fontSize: 12.5, color: '#b45309' }}>
                  Ghi nhận triệu chứng đau mỏi cơ bắp. Khuyến cáo chỉ định xét nghiệm men cơ CK và xem xét giảm liều Statin.
                </div>
              }
              style={{ borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a' }}
            />
          )}
        </div>
      )}
    </Card>
  )
}
