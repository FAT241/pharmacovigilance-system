import { Alert, Button, Card, Form, InputNumber, Select, Space } from 'antd'
import type { ClinicalData } from '../../encounters/server/clinical/types'
import { ScheduleFields } from './ScheduleFields'
import type { OrderEditor, OrderInput } from './types'

export function OrderForm({ editor, drugs, busy, onClose, onSave }: {
  editor: OrderEditor; drugs: ClinicalData['medications']; busy: boolean; onClose: () => void; onSave: (values: OrderInput) => void
}) {
  const [form] = Form.useForm<OrderInput>()
  const selected = Form.useWatch('medicationId', form)
  const item = editor.kind === 'NEW' ? undefined : editor.item
  const drug = drugs.find(m => m.id === selected)
  const unit = drug?.baseUnit ?? item?.doseUnit

  const isAdjustDose = editor.kind === 'REPLACE' && editor.mode === 'ADJUST_DOSE'
  const isReplaceDrug = editor.kind === 'REPLACE' && (!editor.mode || editor.mode === 'REPLACE_DRUG')

  const title = editor.kind === 'NEW'
    ? 'Kê thuốc'
    : editor.kind === 'EDIT'
      ? 'Sửa y lệnh nháp'
      : isAdjustDose
        ? `Điều chỉnh / Giảm liều: ${item?.medication.name}`
        : `Thay thế thuốc khác: ${item?.medication.name}`

  const handleHalfDose = () => {
    const currentDose = form.getFieldValue('dose')
    if (typeof currentDose === 'number' && currentDose > 0) {
      form.setFieldsValue({ dose: Number((currentDose / 2).toFixed(4)) })
    }
  }

  return (
    <Card
      size="small"
      title={title}
      style={{ borderColor: isAdjustDose ? '#0284c7' : isReplaceDrug ? '#d97706' : undefined }}
    >
      {isAdjustDose && (
        <Alert
          showIcon
          type="info"
          message="Xử trí ADR nhẹ/vừa bằng giảm liều"
          description="Giữ nguyên hoạt chất hiện tại, bác sĩ có thể giảm liều dùng (bấm nhanh nút 'Giảm 50% liều') hoặc giãn khoảng cách dùng để theo dõi sự dung nạp của bệnh nhân trước khi xem xét thay thế."
          style={{ marginBottom: 12, borderRadius: 6 }}
        />
      )}
      {isReplaceDrug && (
        <Alert
          showIcon
          type="warning"
          message="Xử trí ADR nghiêm trọng / chống chỉ định"
          description="Lựa chọn một thuốc thuộc nhóm hoạt chất khác để thay thế hoàn toàn y lệnh hiện tại."
          style={{ marginBottom: 12, borderRadius: 6 }}
        />
      )}
      <Form form={form} layout="vertical" onFinish={v => onSave({ ...v, durationDays: v.durationDays ?? null })} initialValues={item ? {
        medicationId: item.medicationId, dose: Number(item.dose), timesPerDay: item.schedule.timesPerDay, slots: item.schedule.slots, route: item.route, durationDays: item.durationDays,
      } : { route: 'Uống' }}>
        <Form.Item name="medicationId" label="Thuốc" rules={[{ required: true }]}>
          <Select
            showSearch
            optionFilterProp="label"
            disabled={(editor.kind === 'EDIT' && !!editor.item.reviewId) || isAdjustDose}
            options={drugs.map(m => ({ value: m.id, label: m.code + ' · ' + m.name + ' ' + m.strength }))}
          />
        </Form.Item>
        {drug && <p>{drug.dosageForm} · {drug.activeIngredients.map(a => a.ingredient.name + ' ' + a.amount + ' mg/' + (drug.baseUnit === 'ML' ? 'mL' : 'viên')).join(', ')}<br />{drug.groups.map(g => g.name).join(', ')}</p>}
        <Form.Item
          name="dose"
          label={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <span>Liều mỗi lần</span>
              {isAdjustDose && (
                <Button size="small" type="dashed" onClick={handleHalfDose} style={{ fontSize: 12, color: '#0284c7' }}>
                  Giảm 50% liều hiện tại
                </Button>
              )}
            </div>
          }
          rules={[{ required: true }]}
        >
          <InputNumber min={0.0001} max={99999999} precision={4} addonAfter={unit ? unit === 'ML' ? 'mL' : 'viên' : undefined} />
        </Form.Item>
        <ScheduleFields />
        <Form.Item name="route" label="Đường dùng" rules={[{ required: true }]}><Select options={['Uống', 'Ngậm dưới lưỡi', 'Qua ống thông'].map(value => ({ value }))} /></Form.Item>
        <Form.Item name="durationDays" label="Số ngày dùng" extra="Để trống nếu dùng đến khi bác sĩ ngừng hoặc xuất viện."><InputNumber min={1} max={365} precision={0} /></Form.Item>
        <Space>
          <Button type="primary" htmlType="submit" loading={busy}>
            {isAdjustDose ? 'Lưu y lệnh giảm liều' : isReplaceDrug ? 'Lưu y lệnh thay thế' : 'Lưu nháp'}
          </Button>
          <Button disabled={busy} onClick={onClose}>Hủy</Button>
        </Space>
      </Form>
    </Card>
  )
}
