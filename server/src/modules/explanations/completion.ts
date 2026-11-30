export type Regimen = { slots?: string[]; medication: string; strength: string; dose: string; unit: string; route: string | null; timesPerDay: number; durationDays: number | null }

export async function completeExplanation(endpoint: string, model: string, key: string | undefined, regimen: Regimen, excerpt: string) {
  const response = await fetch(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: JSON.stringify({ model, temperature: 0, max_tokens: 320, messages: [
      { role: 'system', content: 'Bạn là trợ lý y tế biên soạn hướng dẫn dùng thuốc cho người bệnh bằng tiếng Việt (1 đến 3 câu ngắn gọn, chuẩn xác). Chỉ dựa trên y lệnh và trích đoạn tài liệu tham chiếu được cung cấp. TUYỆT ĐỐI KHÔNG ĐƯỢC NHẦM LẪN: các mục "Chống chỉ định" (như sốc tim, hẹp van động mạch chủ nặng, quá mẫn...) là các tình trạng TUYỆT ĐỐI CẤM DÙNG THUỐC, không bao giờ được viết thành chỉ định hay tác dụng phụ phổ biến. Nêu rõ chỉ định, liều dùng và tác dụng phụ thường gặp nếu có trong trích đoạn. Giữ nguyên số liệu. Chỉ trả về đoạn hướng dẫn.' },
      { role: 'user', content: JSON.stringify({ regimen, reference: excerpt }) },
    ] }) })
  if (!response.ok) throw Error('Dịch vụ AI chưa soạn được nội dung. Vui lòng thử lại.')
  const result = await response.json()
  const content = result.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim() || content.length > 5000 || result.choices[0].finish_reason === 'length') {
    throw Error('Bản soạn AI chưa đầy đủ. Vui lòng thử lại.')
  }
  return content.trim()
}
