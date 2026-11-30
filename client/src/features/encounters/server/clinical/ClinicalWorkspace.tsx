import React, { useEffect, useRef, useState } from 'react'
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Card,
  Modal,
  Form,
  Input,
  Space,
  Spin,
  Tabs,
  Tag,
  Typography,
  Badge,
  Popconfirm,
  message,
} from 'antd'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CommentOutlined,
  DashboardOutlined,
  FileTextOutlined,
  HistoryOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
  StopOutlined,
  WarningOutlined,
  QuestionCircleOutlined,
  ExperimentOutlined,
  ExclamationCircleFilled,
} from '@ant-design/icons'
import { ApiError, requestApi } from '../../../server-workspace/api'
import { statusText } from '../../../prescriptions/server/types'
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
import { ClinicalOverview } from './ClinicalOverview'
import { Measurements } from './Measurements'
import { Publication } from './Publication'
import { ProfileForm } from './ProfileForm'
import { MedicationReview } from './MedicationReview'
import { OrdersPanel } from '../../../prescriptions/server/OrdersPanel'
import { CheckHistoryPanel } from '../../../prescriptions/server/history/CheckHistoryPanel'
import type { Change, ClinicalData, ClinicalRecord } from './types'
import { HeartbeatPulseIcon } from '../../../../shared/components/MedicalIcons'

export function ClinicalWorkspace({
  path,
  name,
  doctorId,
  token,
  onExpired,
  onClose,
}: {
  path: string
  name: string
  doctorId?: string
  token: string
  onExpired: () => void
  onClose: () => void
}) {
  const { message } = App.useApp()
  const [data, setData] = useState<ClinicalData>()
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('summary')
  const [dischargeModalOpen, setDischargeModalOpen] = useState(false)
  const [dischargeSaving, setDischargeSaving] = useState(false)
  const [dischargeForm] = Form.useForm()
  const sending = useRef(false)

  function report(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) onExpired()
    else setError(cause instanceof Error ? cause.message : 'Không thể đọc hồ sơ điều trị.')
  }

  useEffect(() => {
    let current = true
    requestApi<ClinicalData>(path, token)
      .then((result) => {
        if (current) setData(result)
      })
      .catch((cause) => {
        if (current) report(cause)
      })
    return () => {
      current = false
    }
  }, [path, token, reload])

  useEffect(() => {
    const deadlines = data?.record.orders
      .filter((o) => o.status === 'ACTIVE' && o.endedAt)
      .map((o) => Date.parse(o.endedAt!))
    if (!deadlines?.length) return
    const timer = setTimeout(
      () => setReload((v) => v + 1),
      Math.min(2147483647, Math.max(100, Math.min(...deadlines) - Date.now() + 100)),
    )
    return () => clearTimeout(timer)
  }, [data])

  async function save(change: Change) {
    if (!data || sending.current) return false
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const record = await requestApi<ClinicalRecord>(path, token, 'PATCH', {
        ...change,
        version: data.record.version,
      })
      setData({ ...data, record })
      message.success('Đã lưu thông tin hồ sơ.')
      return true
    } catch (cause) {
      report(cause)
      if (cause instanceof ApiError && cause.status === 409) {
        setData(undefined)
        setReload((v) => v + 1)
      }
      return false
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const handleDischarge = async () => {
    if (!data) return
    try {
      const values = await dischargeForm.validateFields()
      setDischargeSaving(true)
      const dischargeUrl = path.replace(/\/clinical$/, '/discharge')
      await requestApi(dischargeUrl, token, 'POST', {
        condition: values.condition?.trim(),
        followUp: values.followUp?.trim(),
        version: data.record.version,
      })
      message.success('Đã xác nhận xuất viện và kết thúc các y lệnh nội trú thành công.')
      setDischargeModalOpen(false)
      setReload((v) => v + 1)
    } catch (cause) {
      report(cause)
    } finally {
      setDischargeSaving(false)
    }
  }

  const editable = Boolean(data && !data.record.dischargedAt && data.record.doctorId === doctorId)
  const record = data?.record

  const activeOrdersCount = record?.orders.filter((o) => o.status === 'ACTIVE').length || 0
  const pendingReviewCount = record?.reconciliation.filter((r) => r.decision === 'PENDING').length || 0

  // Active Pharmacovigilance calculations
  const activeOrders = record?.orders.filter((o) => o.status === 'ACTIVE') || []
  const isTakingAmlo = activeOrders.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('amlo') || n.includes('amlor')
  })
  const isTakingAcei = activeOrders.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('enalapril') || n.includes('renitec')
  })
  const isTakingStatin = activeOrders.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('atorvastatin') || n.includes('lipitor')
  })
  const isTakingGliclazide = activeOrders.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('gliclazid') || n.includes('diamicron')
  })
  const isTakingAntidiabetic = activeOrders.some((o) => {
    const n = o.medication.name.toLowerCase()
    return n.includes('gliclazid') || n.includes('diamicron') || n.includes('metformin') || n.includes('glucophage') || n.includes('insulin')
  })

  const hasEdema = evaluateSymptomStatus(record?.progressNotes, EDEMA_ACTIVE_KEYWORDS, EDEMA_RESOLVED_KEYWORDS)
  const hasCough = evaluateSymptomStatus(record?.progressNotes, COUGH_ACTIVE_KEYWORDS, COUGH_RESOLVED_KEYWORDS)
  const hasMyalgia = evaluateSymptomStatus(record?.progressNotes, MYALGIA_ACTIVE_KEYWORDS, MYALGIA_RESOLVED_KEYWORDS)
  const hasHypo = evaluateSymptomStatus(record?.progressNotes, HYPO_ACTIVE_KEYWORDS, HYPO_RESOLVED_KEYWORDS)

  const latestGlucoseObs = (record?.observations || []).find((o) => o.kind === 'GLUCOSE' || o.kind.toLowerCase().includes('đường huyết') || o.kind.toLowerCase().includes('glucose'))
  const glucoseVal = latestGlucoseObs ? Number(latestGlucoseObs.value) : null
  const isLowGlucose = glucoseVal !== null && glucoseVal <= 3.9

  const hasDiabetesDiagnosis = (record?.diagnoses || []).some(
    (d) => d.code.startsWith('E10') || d.code.startsWith('E11') || d.code.startsWith('E14') || d.name.toLowerCase().includes('đái tháo đường')
  ) || (record?.patient.conditions || []).some(
    (c) => c.code.startsWith('E10') || c.code.startsWith('E11') || c.code.startsWith('E14') || c.name.toLowerCase().includes('đái tháo đường')
  )

  const hasGliclazideHypo = isTakingGliclazide && (isLowGlucose || hasHypo)
  const hasNoDiabetesWarning = isTakingAntidiabetic && !hasDiabetesDiagnosis

  const initialWeight = record && record.weights.length > 0 ? Number(record.weights[record.weights.length - 1].kilograms) : null
  const currentWeight = record && record.weights.length > 0 ? Number(record.weights[0].kilograms) : null
  const weightGain = initialWeight && currentWeight ? Number((currentWeight - initialWeight).toFixed(1)) : 0
  const hasWeightGainAmlo = isTakingAmlo && weightGain >= 2

  const hasAmloEdema = isTakingAmlo && (hasEdema || hasWeightGainAmlo)
  const hasAceiCough = isTakingAcei && hasCough
  const hasStatinMyo = isTakingStatin && hasMyalgia

  return (
    <div className="clinical-workspace-root page-entrance" style={{ display: 'grid', gap: 16, minWidth: 0, maxWidth: '100%', width: '100%' }}>
      {/* Top Header: Breadcrumbs & Quick Back */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, minWidth: 0, width: '100%' }}>
        <Breadcrumb
          items={[
            {
              title: (
                <Button type="link" style={{ padding: 0 }} onClick={onClose} icon={<ArrowLeftOutlined />}>
                  Danh sách bệnh nhân
                </Button>
              ),
            },
            { title: `${name} (${record?.patient.patientCode || '...'})` },
            { title: record?.dischargedAt ? 'Hồ sơ đã xuất viện' : 'Đợt điều trị nội trú' },
          ]}
        />

        <Space wrap>
          <Button icon={<ArrowLeftOutlined />} onClick={onClose} disabled={busy}>
            Quay lại danh sách
          </Button>
          {!editable && data && !data.record.dischargedAt && doctorId && (
            <Popconfirm
              title="Tiếp nhận phụ trách bệnh nhân"
              description={`Bệnh nhân hiện do ${data.record.doctor?.fullName || 'bác sĩ khác'} phụ trách. Bạn có chắc muốn tiếp nhận bệnh nhân này về cho mình?`}
              okText="Xác nhận tiếp nhận"
              cancelText="Hủy"
              onConfirm={async () => {
                setBusy(true)
                try {
                  const encounterPath = path.replace(/\/clinical$/, '')
                  await requestApi(encounterPath + '/assign-doctor', token, 'PATCH')
                  message.success('Đã chuyển quyền phụ trách bệnh nhân sang cho bạn!')
                  setReload(v => v + 1)
                } catch (err: any) {
                  message.error(err instanceof Error ? err.message : 'Không chuyển được quyền phụ trách')
                } finally {
                  setBusy(false)
                }
              }}
            >
              <Button
                type="primary"
                style={{ background: '#059669', borderColor: '#059669' }}
                loading={busy}
              >
                Tiếp nhận phụ trách bệnh nhân này
              </Button>
            </Popconfirm>
          )}
          {editable && (
            <>
              <Button
                type="primary"
                icon={<img src="/images/nav-meds.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 4 }} alt="" />}
                onClick={() => setTab('orders')}
                style={{ background: '#0284c7' }}
              >
                Kê đơn thuốc ({activeOrdersCount} đang dùng)
              </Button>
              <Button danger icon={<CheckCircleOutlined />} onClick={() => setDischargeModalOpen(true)}>
                Xuất viện
              </Button>
            </>
          )}
        </Space>
      </div>

      {error && (
        <Alert
          showIcon
          type="error"
          message={error}
          action={
            <Button
              size="small"
              onClick={() => {
                setError('')
                setData(undefined)
                setReload((v) => v + 1)
              }}
            >
              Tải lại
            </Button>
          }
        />
      )}

      {/* Patient Clinical Banner Card */}
      {record && (
        <Card
          bordered={false}
          className="card-hover-lift"
          style={{
            borderRadius: 12,
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
          }}
          bodyStyle={{ padding: '16px 20px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            {/* Patient Identity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <img
                src="/images/patient-elderly.jpg"
                alt="Avatar bệnh nhân"
                style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid #0284c7' }}
              />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Typography.Title level={4} style={{ margin: 0, color: '#0f172a' }}>
                    {name}
                  </Typography.Title>
                  <Tag color="cyan" style={{ fontWeight: 600, fontSize: 13, borderRadius: 6 }}>
                    Mã BN: {record.patient.patientCode}
                  </Tag>
                  {record.dischargedAt ? (
                    <Tag color="default" icon={<StopOutlined />}>
                      Đã xuất viện ({new Date(record.dischargedAt).toLocaleDateString('vi-VN')})
                    </Tag>
                  ) : (
                    <Tag color="success" icon={<CheckCircleOutlined />}>
                      Đang điều trị nội trú
                    </Tag>
                  )}
                </div>
                <div style={{ color: '#64748b', fontSize: 13, marginTop: 4, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <span>Ngày nhập viện: <strong>{new Date(record.admittedAt).toLocaleString('vi-VN')}</strong></span>
                  <span>Bác sĩ phụ trách: <strong>{record.doctor.fullName}</strong></span>
                  {record.patient.historyNote && <span>Tiền sử: <em>{record.patient.historyNote}</em></span>}
                </div>
              </div>
            </div>

            {/* Clinical Alerts / Allergies / Diagnoses Tags */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {hasGliclazideHypo && (
                  <Tag
                    color="error"
                    icon={<ExclamationCircleFilled />}
                    style={{ fontWeight: 600, cursor: 'pointer', border: '1px solid #f87171' }}
                    onClick={() => setTab('summary')}
                  >
                    🚨 Nguy cơ ADR: Tụt đường huyết (Gliclazid){glucoseVal !== null ? ` (${glucoseVal} mmol/L)` : ''}
                  </Tag>
                )}
                {hasNoDiabetesWarning && (
                  <Tag
                    color="warning"
                    icon={<ExclamationCircleFilled />}
                    style={{ fontWeight: 600, cursor: 'pointer', border: '1px solid #fde68a' }}
                    onClick={() => setTab('summary')}
                  >
                    ⚠️ Chưa có CĐ ĐTĐ (Kê thuốc hạ ĐH)
                  </Tag>
                )}
                {hasAmloEdema && (
                  <Tag
                    color="error"
                    icon={<ExclamationCircleFilled />}
                    style={{ fontWeight: 600, cursor: 'pointer', border: '1px solid #f87171' }}
                    onClick={() => setTab('summary')}
                  >
                    🚨 Nghi ngờ ADR: Phù ngoại vi (Amlodipine) {weightGain >= 2 ? `(+${weightGain}kg)` : ''}
                  </Tag>
                )}
                {hasAceiCough && (
                  <Tag
                    color="warning"
                    icon={<ExclamationCircleFilled />}
                    style={{ fontWeight: 600, cursor: 'pointer', border: '1px solid #fde68a' }}
                    onClick={() => setTab('summary')}
                  >
                    ⚠️ Nghi ngờ ADR: Ho khan (Enalapril)
                  </Tag>
                )}
                {hasStatinMyo && (
                  <Tag
                    color="warning"
                    icon={<ExclamationCircleFilled />}
                    style={{ fontWeight: 600, cursor: 'pointer', border: '1px solid #fde68a' }}
                    onClick={() => setTab('summary')}
                  >
                    ⚠️ Nghi ngờ ADR: Đau cơ (Atorvastatin)
                  </Tag>
                )}

                {record.allergyStatus === 'REPORTED' ? (
                  <Tag color="error" icon={<WarningOutlined />} style={{ fontWeight: 600 }}>
                    Có dị ứng: {record.allergens.map((a) => a.name).join(', ') || 'Đã ghi nhận'}
                  </Tag>
                ) : record.allergyStatus === 'NONE_REPORTED' ? (
                  <Tag color="success" icon={<CheckCircleOutlined />}>
                    Chưa ghi nhận dị ứng thuốc
                  </Tag>
                ) : (
                  <Tag color="warning" icon={<QuestionCircleOutlined />}>
                    Chưa xác minh dị ứng
                  </Tag>
                )}

                {record.diagnoses.map((d) => (
                  <Tag key={d.code} color="blue" style={{ fontWeight: 500 }}>
                    {d.code} · {d.name}
                  </Tag>
                ))}
              </div>

              <div style={{ fontSize: 12, color: '#64748b' }}>
                Y lệnh hiệu lực: <strong style={{ color: '#0284c7' }}>{activeOrdersCount}</strong> thuốc · Thuốc tại nhà chờ đối chiếu: <strong style={{ color: pendingReviewCount ? '#d97706' : '#059669' }}>{pendingReviewCount}</strong>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Main Tabs Workspace */}
      {data ? (
        <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 4px 14px rgba(15,23,42,0.03)', minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>
          <Spin spinning={busy}>
            <Tabs
              activeKey={tab}
              onChange={setTab}
              size="large"
              type="card"
              items={[
                {
                  key: 'summary',
                  label: (
                    <span>
                      <img src="/images/nav-patient.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Tổng quan
                    </span>
                  ),
                  children: (
                    <ClinicalOverview
                      data={data}
                      editable={editable}
                      onSave={save}
                      onNavigate={setTab}
                    />
                  ),
                },
                {
                  key: 'profile',
                  label: (
                    <span>
                      <img src="/images/nav-profile.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Lâm sàng & Tiền sử
                    </span>
                  ),
                  children: <ProfileForm data={data} editable={editable} onSave={save} />,
                },
                {
                  key: 'measurements',
                  label: (
                    <span>
                      <img src="/images/icon-vitals.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Sinh hiệu & Xét nghiệm
                    </span>
                  ),
                  children: <Measurements data={data} editable={editable} onSave={save} />,
                },
                {
                  key: 'review',
                  label: (
                    <span>
                      <Badge count={pendingReviewCount} size="small" offset={[6, 0]}>
                        <img src="/images/icon-bottle.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Đối chiếu thuốc tại nhà
                      </Badge>
                    </span>
                  ),
                  children: <MedicationReview data={data} editable={editable} onSave={save} />,
                },
                {
                  key: 'orders',
                  label: (
                    <span>
                      <Badge count={activeOrdersCount} size="small" offset={[6, 0]} color="#0284c7">
                        <img src="/images/nav-meds.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Y lệnh & Kê đơn thuốc
                      </Badge>
                    </span>
                  ),
                  children: (
                    <OrdersPanel
                      data={data}
                      editable={editable}
                      doctorId={doctorId}
                      path={path}
                      token={token}
                      onUpdate={setData}
                      onExpired={onExpired}
                    />
                  ),
                },
                {
                  key: 'history',
                  label: (
                    <span>
                      <img src="/images/nav-rules.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Đánh giá & Lịch sử cảnh báo
                    </span>
                  ),
                  children: tab === 'history' && (
                    <CheckHistoryPanel
                      clinicalPath={path}
                      token={token}
                      record={data.record}
                      editable={editable}
                      onExpired={onExpired}
                      onRefresh={setData}
                    />
                  ),
                },
                {
                  key: 'publication',
                  label: (
                    <span>
                      <img src="/images/nav-treatment.gif" width={18} height={18} style={{ verticalAlign: 'middle', marginRight: 6 }} alt="" /> Dặn dò & Xuất viện
                    </span>
                  ),
                  children: <Publication record={data.record} editable={editable} onSave={save} />,
                },
              ]}
            />
          </Spin>
        </Card>
      ) : (
        !error && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
            <div style={{ marginTop: 12, color: '#64748b' }}>Đang nạp hồ sơ lâm sàng bệnh nhân...</div>
          </div>
        )
      )}

      {/* Discharge Confirmation Modal */}
      <Modal
        open={dischargeModalOpen}
        title="Xác nhận Xuất viện cho Bệnh nhân"
        okText="Xác nhận xuất viện"
        cancelText="Đóng"
        confirmLoading={dischargeSaving}
        okButtonProps={{ danger: true }}
        onOk={handleDischarge}
        onCancel={() => setDischargeModalOpen(false)}
        width={620}
      >
        <div style={{ marginBlock: 12 }}>
          <Alert
            type="warning"
            showIcon
            message="Lưu ý khi xuất viện:"
            description="Khi xác nhận xuất viện, đợt điều trị sẽ chính thức đóng lại và tất cả các y lệnh thuốc nội trú đang có hiệu lực dưới đây sẽ tự động kết thúc."
            style={{ marginBottom: 16 }}
          />

          {data && (
            <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16, fontSize: 13 }}>
              <div style={{ marginBottom: 6 }}>
                <strong>Chẩn đoán đợt điều trị: </strong>
                <span>{data.record.diagnoses.map((d) => d.code + ' · ' + d.name).join('; ') || 'Chưa ghi nhận'}</span>
              </div>
              <div style={{ marginBottom: 6 }}>
                <strong>Kiểm tra an toàn gần nhất: </strong>
                <span>
                  {data.record.checks[0] ? (
                    <Tag color={data.record.checks[0].status === 'NO_ALERT' ? 'success' : data.record.checks[0].status === 'ERROR' ? 'error' : 'warning'}>
                      {statusText[data.record.checks[0].status]}
                    </Tag>
                  ) : (
                    'Chưa có lần kiểm tra'
                  )}
                </span>
              </div>
              <div>
                <strong>Danh sách y lệnh sẽ kết thúc ({activeOrders.length} thuốc):</strong>
                {activeOrders.length > 0 ? (
                  <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
                    {activeOrders.map((o) => (
                      <li key={o.id} style={{ marginBottom: 4 }}>
                        <strong style={{ color: '#0369a1' }}>{o.medication.name}</strong> ({o.medication.strength}) — Liều: {o.dose} {o.doseUnit === 'ML' ? 'mL' : 'viên'}/lần, {o.schedule.timesPerDay} lần/ngày {o.route ? `(${o.route})` : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span style={{ color: '#64748b', fontStyle: 'italic', marginLeft: 6 }}>Không có y lệnh thuốc đang hiệu lực</span>
                )}
              </div>
            </div>
          )}

          <Form form={dischargeForm} layout="vertical">
            <Form.Item name="condition" label="Tình trạng người bệnh khi xuất viện">
              <Input.TextArea placeholder="Ví dụ: Huyết áp ổn định (125/80 mmHg), hết đau đầu, đường huyết kiểm soát tốt..." rows={3} maxLength={2000} />
            </Form.Item>
            <Form.Item name="followUp" label="Dặn dò tái khám & Thuốc ngoại trú">
              <Input.TextArea placeholder="Ví dụ: Tái khám sau 2 tuần, duy trì chế độ ăn giảm muối, uống thuốc đều đặn theo đơn ngoại trú..." rows={3} maxLength={3000} />
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </div>
  )
}
