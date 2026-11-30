# Phân tích và thiết kế hệ thống DACS4

## 3.1 Giới thiệu và mục tiêu

**Đề tài:** Xây dựng ứng dụng Client–Server hỗ trợ kê đơn và cảnh giác dược cho bác sĩ điều trị nội trú. Phạm vi thí điểm gồm tăng huyết áp và đái tháo đường típ 2, sử dụng dữ liệu bệnh nhân mô phỏng. Hệ thống quản lý từ nhập viện, chẩn đoán và kê đơn đến xuất viện. Bộ luật hỗ trợ phát hiện chống chỉ định, tương tác và nguy cơ quá liều theo cân nặng. Bác sĩ quyết định điều trị. AI diễn giải đơn đã xác nhận từ dữ liệu tham chiếu đã kiểm tra. Bác sĩ duyệt nội dung trước khi bệnh nhân xem.

Căn cứ phạm vi là đề cương Đồ án cơ sở 4 của Lê Nhuận Phát. Bố cục tham khảo báo cáo thực tập thực tế và tài liệu phân tích hệ thống web game cờ vua. 
## 3.2 Yêu cầu chức năng và tác nhân

| Mã | Tác nhân | Kết quả |
|---|---|---|
| UC01 | Bác sĩ, Bệnh nhân, Quản trị viên | Đăng nhập và nhận JWT theo vai trò. Bác sĩ và quản trị viên dùng tên đăng nhập/mật khẩu, bệnh nhân dùng mã bệnh nhân theo đề cương. |
| UC02 | Bác sĩ | Tra cứu hoặc tạo hồ sơ, cấp mã bệnh nhân khi tiếp nhận lần đầu, mở đợt điều trị. |
| UC03 | Bác sĩ | Cập nhật tiền sử, bệnh nền, dị ứng, thuốc đang dùng, chẩn đoán, sinh hiệu và xét nghiệm. |
| UC04 | Bác sĩ | Kiểm tra và xác nhận kê đơn, bổ sung, thay đổi hoặc ngừng y lệnh. |
| UC05 | Bác sĩ | Đánh giá lại các y lệnh đang có hiệu lực theo dữ liệu hiện tại. |
| UC06 | Bác sĩ | Tra cứu kết quả kiểm tra, cảnh báo và giải trình. |
| UC07 | Bác sĩ, dịch vụ AI | Soạn, xem, chỉnh sửa và duyệt nội dung giải thích cho đơn đã xác nhận. |
| UC08 | Bác sĩ | Ghi thời điểm xuất viện và đóng đợt điều trị. |
| UC09 | Bệnh nhân | Chỉ đọc chẩn đoán, đơn đã xác nhận, tư vấn và giải thích đã duyệt của mình. |
| UC10 | Quản trị viên | Quản lý tài khoản bác sĩ và bệnh nhân. |
| UC11 | Quản trị viên | Quản lý danh mục thuốc. |
| UC12 | Quản trị viên | Giám sát hồ sơ, đơn và lịch sử cảnh báo ở chế độ chỉ đọc. |
| UC13 | Quản trị viên | Tạm ngưng luật khẩn cấp, ghi lý do và thông báo qua Socket.IO. |

Dữ liệu bệnh nền, dị ứng và thuốc được chọn theo mã danh mục. Sinh hiệu và xét nghiệm định lượng lưu giá trị, đơn vị, thời điểm đo. Tiền sử thuộc hồ sơ bệnh nhân. Chẩn đoán, chỉ số, y lệnh và tư vấn gắn với đợt điều trị.

## 3.3 Yêu cầu phi chức năng

- Máy chủ xác thực JWT, phân quyền theo vai trò và kiểm tra phạm vi bản ghi. Băm mật khẩu bằng bcrypt. API bệnh nhân lấy danh tính từ phiên xác thực.
- Máy chủ phân biệt kết quả không có cảnh báo, thiếu dữ liệu đối chiếu và lỗi chạy bộ luật. Giữ lịch sử của các lần kiểm tra, kể cả lần không có cảnh báo.
- Kiểm tra lại khi nội dung y lệnh, hồ sơ liên quan hoặc bộ luật thay đổi trước lúc xác nhận. Ghi nhận đơn, thay đổi y lệnh và giải trình trong cùng giao dịch. Yêu cầu gửi lặp trả kết quả đã ghi nhận.
- Lưu bằng chứng và phiên bản luật tại thời điểm kiểm tra. Sau khi kết nối lại, ứng dụng lấy trạng thái hiện tại từ REST API.
- Dịch vụ AI có trạng thái thất bại và có thể thử lại. Máy chủ gửi payload ẩn danh theo danh sách trường cho phép: thuốc, cách dùng và trích đoạn tham chiếu cần thiết. Loại tên, mã bệnh nhân, mã hồ sơ, địa chỉ, ngày sinh và ghi chú tự do. Chỉ công bố bản được bác sĩ duyệt.

## 3.4 Mô hình Use Case

```mermaid
flowchart LR
    BS[Bác sĩ]
    BN[Bệnh nhân]
    QT[Quản trị viên]
    AI[Dịch vụ AI]
    subgraph HT[Hệ thống nội trú]
        UC01(["UC01 Đăng nhập"])
        UC02(["UC02 Tiếp nhận bệnh nhân"])
        UC03(["UC03 Cập nhật hồ sơ"])
        UC04(["UC04 Kê đơn và kiểm tra cảnh báo"])
        UC05(["UC05 Đánh giá lại điều trị"])
        UC06(["UC06 Xem lịch sử cảnh báo"])
        UC07(["UC07 Soạn và duyệt giải thích"])
        UC08(["UC08 Xuất viện"])
        UC09(["UC09 Xem kết quả điều trị"])
        UC10(["UC10 Quản lý tài khoản"])
        UC11(["UC11 Quản lý danh mục thuốc"])
        UC12(["UC12 Giám sát hệ thống"])
        UC13(["UC13 Tạm ngưng luật khẩn cấp"])
    end
    BS --- UC01 & UC02 & UC03 & UC04 & UC05 & UC06 & UC07 & UC08
    BN --- UC01 & UC09
    QT --- UC01 & UC10 & UC11 & UC12 & UC13
    AI --- UC07
```

### UC01 Đăng nhập

**Tiền điều kiện.** Tài khoản đang hoạt động.

**Luồng chính và kết quả.** Người dùng nhập thông tin theo vai trò. API xác thực và cấp JWT.

**Luồng ngoại lệ.** Thông tin sai hoặc tài khoản vô hiệu hóa thì từ chối.

### UC02 Tiếp nhận bệnh nhân

Bác sĩ đã đăng nhập tìm bệnh nhân theo mã hoặc thông tin hành chính. Nếu chưa có hồ sơ, bác sĩ nhập dữ liệu bắt buộc và máy chủ cấp mã duy nhất. Bác sĩ chọn hồ sơ để mở đợt điều trị. Máy chủ ghi người tiếp nhận, thời điểm nhập viện và trả về hồ sơ đợt điều trị. Nếu dữ liệu thiếu, giao diện chỉ rõ trường cần bổ sung.

### UC03 Cập nhật hồ sơ

**Tiền điều kiện.** Bác sĩ có quyền trên đợt đang mở.

**Luồng chính và kết quả.** Bác sĩ chọn mục, nhập dữ liệu, máy chủ kiểm tra danh mục, giá trị và đơn vị rồi lưu.

**Luồng ngoại lệ.** Dữ liệu không hợp lệ hoặc đợt đã đóng thì trả lỗi.

### UC04 Kê đơn và kiểm tra cảnh báo

1. Bác sĩ có quyền thao tác trong đợt đang mở nhập thuốc, liều, đơn vị, đường dùng, lịch dùng và thời hạn.
2. Khi bác sĩ chọn xác nhận kê đơn, máy chủ kiểm tra danh sách thuốc dự kiến dùng đồng thời sau thay đổi, cùng dữ liệu hồ sơ hiện tại và các luật đang hoạt động.
3. Máy chủ lưu lần kiểm tra và hiển thị cảnh báo cạnh thuốc liên quan. Nếu thiếu dữ liệu, chỉ rõ mục chưa đủ căn cứ. Nếu kiểm tra lỗi, báo chưa hoàn tất và cho thử lại.
4. Bác sĩ chọn **Sửa y lệnh** hoặc **Tiếp tục kê và giải trình** khi có cảnh báo. Nếu tiếp tục, lý do giải trình là bắt buộc. Khi bác sĩ sửa y lệnh hoặc dữ liệu đối chiếu đã thay đổi, máy chủ chạy lại kiểm tra.
5. Máy chủ lưu đơn, y lệnh mới, việc kết thúc các y lệnh bị ngừng hoặc thay thế, người xác nhận, thời điểm, kết quả kiểm tra và giải trình trong cùng giao dịch.

Một đợt điều trị có thể có nhiều y lệnh hiệu lực cùng lúc. Đổi liều một thuốc kết thúc y lệnh cũ của thuốc đó và tạo y lệnh thay thế. Giao diện phân tách hai chế độ xử trí chuyên biệt cho y lệnh đang hiệu lực: **"Điều chỉnh / Giảm liều"** (`ADJUST_DOSE`) giữ cố định hoạt chất đang dùng kèm phím tắt giảm 50% liều khi xử trí ADR nhẹ/vừa, và **"Thay thế thuốc khác"** (`REPLACE_DRUG`) khi gặp ADR nghiêm trọng hoặc chống chỉ định. Các thuốc khác tiếp tục theo y lệnh hiện có. Lịch sử lưu theo lần kê, danh sách thuốc đang dùng truy vấn theo hiệu lực của từng y lệnh.

### UC05 Đánh giá lại điều trị

Bác sĩ chủ động chọn đánh giá tại mốc nhập viện nếu có y lệnh, khi có diễn biến hoặc xét nghiệm quan trọng, hoặc trước xuất viện. Máy chủ kiểm tra tất cả y lệnh đang có hiệu lực theo dữ liệu mới nhất, lưu và hiển thị kết quả. Nếu chưa có y lệnh hiệu lực, giao diện báo chưa có đối tượng đánh giá. Lưu sinh hiệu hoặc xét nghiệm chỉ cập nhật hồ sơ. Nếu cần đổi thuốc, bác sĩ thực hiện UC04.

### UC06 Xem lịch sử cảnh báo

**Tiền điều kiện.** Bác sĩ có quyền xem đợt điều trị.

**Luồng chính và kết quả.** Chọn đợt và lần kiểm tra. API trả cảnh báo, phiên bản luật, bằng chứng và giải trình đã lưu.

**Luồng ngoại lệ.** Nếu chưa có lần kiểm tra, hiển thị danh sách rỗng.

### UC07 Soạn và duyệt giải thích

Đơn đã xác nhận là đầu vào. Máy chủ lấy chi tiết đơn và dữ liệu tham chiếu đã kiểm tra, gửi đến dịch vụ AI để diễn giải thời điểm dùng, lưu ý và dấu hiệu cần báo lại nếu có trong dữ liệu nguồn. Nội dung ở trạng thái **Chờ duyệt**. Bác sĩ xem, sửa và duyệt. Máy chủ lưu bản duyệt, người duyệt, thời điểm và đơn tương ứng. Khi thay đổi y lệnh, nội dung cho chỉ định mới cần được duyệt theo đơn mới. Dịch vụ AI lỗi thì ghi trạng thái thất bại và cho thử lại.

### UC08 Xuất viện

**Tiền điều kiện.** Bác sĩ có quyền trên đợt đang mở.

**Luồng chính và kết quả.** Bác sĩ xác nhận xuất viện. Máy chủ đóng đợt và kết thúc y lệnh nội trú còn hiệu lực trong cùng giao dịch.

**Luồng ngoại lệ.** Nếu đợt đã đóng, trả trạng thái hiện tại.

### UC09 Xem kết quả điều trị

**Tiền điều kiện.** Bệnh nhân đã đăng nhập.

**Luồng chính và kết quả.** API lấy hồ sơ từ danh tính đã xác thực, trả chẩn đoán được công bố, đơn đã xác nhận, tư vấn và giải thích đã duyệt.

**Luồng ngoại lệ.** API từ chối truy cập hồ sơ khác.

### UC10 Quản lý tài khoản

**Tiền điều kiện.** Quản trị viên đã đăng nhập.

**Luồng chính và kết quả.** Quản trị viên tạo, sửa hoặc vô hiệu hóa tài khoản. API kiểm tra vai trò, trường bắt buộc và tính duy nhất trước khi lưu.

**Luồng ngoại lệ.** Báo lỗi khi mã hoặc tên đăng nhập bị trùng.

### UC11 Quản lý danh mục thuốc

**Tiền điều kiện.** Quản trị viên đã đăng nhập.

**Luồng chính và kết quả.** Quản trị viên cập nhật thuốc và ánh xạ hoạt chất, nhóm dược lý, tác nhân dị ứng. Thuốc đã dùng có thể được đánh dấu ngừng sử dụng để giữ lịch sử.

**Luồng ngoại lệ.** API từ chối mã trùng hoặc ánh xạ đến mục danh mục không tồn tại.

### UC12 Giám sát hệ thống

**Tiền điều kiện.** Quản trị viên đã đăng nhập.

**Luồng chính và kết quả.** Lọc hồ sơ, đơn hoặc lần kiểm tra. API trả dữ liệu chỉ đọc.

**Luồng ngoại lệ.** Yêu cầu sửa dữ liệu nghiệp vụ bằng quyền giám sát bị từ chối.

### UC13 Tạm ngưng luật khẩn cấp

Quản trị viên chọn luật đang hoạt động và nhập lý do. Máy chủ kiểm tra quyền, cập nhật trạng thái và ghi nhật ký. Sau khi lưu thành công, máy chủ phát sự kiện Socket.IO cho các phiên bác sĩ đang kết nối. Bộ máy luật dùng trạng thái lưu trên máy chủ cho lần kiểm tra tiếp theo. Lịch sử cảnh báo giữ căn cứ và phiên bản gốc.

## 3.5 Kiến trúc và mô hình lớp

- Desktop Windows: Electron, React, TypeScript, Vite, Ant Design. Tách tiến trình chính và renderer, bật context isolation, giới hạn IPC.
- Máy chủ: Node.js, Express, TypeScript, Prisma, PostgreSQL. REST xử lý nghiệp vụ, JWT xác thực, Socket.IO thông báo tạm ngưng luật. Rule engine chạy ở máy chủ.
- Tích hợp AI: máy chủ gọi dịch vụ LLM qua HTTPS sau khi xác nhận đơn. Dữ liệu tham chiếu nhập từ Dược thư quốc gia và nguồn được chuyên môn kiểm tra. Rule engine quyết định kết quả cảnh báo theo luật, bác sĩ quyết định kê đơn.
- Đóng gói dự kiến bằng electron-builder. Client cần kết nối tới máy chủ qua mạng nội bộ hoặc Internet để lưu hồ sơ, kê đơn và chạy luật. Dịch vụ AI bên ngoài cần Internet. Git và Postman hỗ trợ phát triển.

```mermaid
classDiagram
    class User {
        uuid id
        string role
        string username
        string passwordHash
        string status
    }
    class Patient {
        uuid id
        uuid userId
        string patientCode
        string fullName
    }
    class Encounter {
        uuid id
        uuid patientId
        uuid doctorId
        timestamptz admittedAt
        timestamptz dischargedAt
        string admissionNote
        int version
    }
    class Disease {
        uuid id
        string code
        string name
    }
    class Allergen {
        uuid id
        string code
        string name
    }
    class Medication {
        uuid id
        string code
        string name
        string strength
        bool active
    }
    class Ingredient {
        uuid id
        string code
        string name
    }
    class DrugGroup {
        uuid id
        string code
        string name
    }
    class MedicationIngredient {
        uuid medicationId
        uuid ingredientId
    }
    class MedicationGroup {
        uuid medicationId
        uuid groupId
    }
    class MedicationAllergen {
        uuid medicationId
        uuid allergenId
    }
    class PatientCondition {
        uuid id
        uuid patientId
        uuid diseaseId
        timestamptz recordedAt
    }
    class PatientAllergy {
        uuid id
        uuid patientId
        uuid allergenId
        timestamptz recordedAt
    }
    class PatientMedication {
        uuid id
        uuid patientId
        uuid medicationId
        timestamptz recordedAt
        timestamptz endedAt
    }
    class Diagnosis {
        uuid id
        uuid encounterId
        uuid diseaseId
        timestamptz diagnosedAt
    }
    class Observation {
        uuid id
        uuid encounterId
        string type
        decimal value
        string unit
        timestamptz measuredAt
    }
    class Prescription {
        uuid id
        uuid encounterId
        uuid doctorId
        string status
        timestamptz confirmedAt
        uuid idempotencyKey
        string requestHash
    }
    class PrescriptionItem {
        uuid id
        uuid prescriptionId
        uuid medicationId
        decimal dose
        string doseUnit
        string route
        jsonb schedule
        timestamptz startedAt
        timestamptz endedAt
        string endReason
        uuid endedBy
        uuid replacesItemId
    }
    class AlertRule {
        uuid id
        string code
        int version
        string category
        jsonb condition
        string message
        string sourceRef
        bool active
    }
    class RuleDisease {
        uuid ruleId
        uuid diseaseId
    }
    class RuleCheck {
        uuid id
        uuid encounterId
        uuid prescriptionId
        string trigger
        uuid requestedBy
        timestamptz checkedAt
        string status
        jsonb contextSnapshot
        string overrideReason
        uuid confirmedBy
        timestamptz confirmedAt
    }
    class Alert {
        uuid id
        uuid ruleCheckId
        uuid ruleId
        string messageSnapshot
        jsonb evidence
    }
    class DrugReference {
        uuid id
        uuid medicationId
        string content
        string sourceRef
        string reviewStatus
    }
    class Explanation {
        uuid id
        uuid prescriptionId
        string status
        string draftContent
        string approvedContent
        uuid approvedBy
        timestamptz approvedAt
    }
    class TreatmentAdvice {
        uuid id
        uuid encounterId
        uuid doctorId
        string content
        timestamptz publishedAt
    }
    class RuleChangeLog {
        uuid id
        uuid ruleId
        uuid changedBy
        bool oldStatus
        bool newStatus
        string reason
        timestamptz changedAt
    }
    User "1" -- "0..1" Patient : userId
    Patient "1" -- "0..*" Encounter : patientId
    User "1" -- "0..*" Encounter : doctorId
    Medication "1" -- "0..*" MedicationIngredient : medicationId
    Ingredient "1" -- "0..*" MedicationIngredient : ingredientId
    Medication "1" -- "0..*" MedicationGroup : medicationId
    DrugGroup "1" -- "0..*" MedicationGroup : groupId
    Medication "1" -- "0..*" MedicationAllergen : medicationId
    Allergen "1" -- "0..*" MedicationAllergen : allergenId
    Patient "1" -- "0..*" PatientCondition : patientId
    Disease "1" -- "0..*" PatientCondition : diseaseId
    Patient "1" -- "0..*" PatientAllergy : patientId
    Allergen "1" -- "0..*" PatientAllergy : allergenId
    Patient "1" -- "0..*" PatientMedication : patientId
    Medication "1" -- "0..*" PatientMedication : medicationId
    Encounter "1" -- "0..*" Diagnosis : encounterId
    Disease "1" -- "0..*" Diagnosis : diseaseId
    Encounter "1" -- "0..*" Observation : encounterId
    Encounter "1" -- "0..*" Prescription : encounterId
    User "1" -- "0..*" Prescription : doctorId
    Prescription "1" -- "0..*" PrescriptionItem : prescriptionId
    Medication "1" -- "0..*" PrescriptionItem : medicationId
    User "0..1" -- "0..*" PrescriptionItem : endedBy
    PrescriptionItem "0..1" -- "0..1" PrescriptionItem : replacesItemId
    AlertRule "1" -- "0..*" RuleDisease : ruleId
    Disease "1" -- "0..*" RuleDisease : diseaseId
    Encounter "1" -- "0..*" RuleCheck : encounterId
    Prescription "0..1" -- "0..*" RuleCheck : prescriptionId
    User "1" -- "0..*" RuleCheck : requestedBy
    User "0..1" -- "0..*" RuleCheck : confirmedBy
    RuleCheck "1" -- "0..*" Alert : ruleCheckId
    AlertRule "1" -- "0..*" Alert : ruleId
    Medication "1" -- "0..*" DrugReference : medicationId
    Prescription "1" -- "0..*" Explanation : prescriptionId
    User "0..1" -- "0..*" Explanation : approvedBy
    Encounter "1" -- "0..*" TreatmentAdvice : encounterId
    User "1" -- "0..*" TreatmentAdvice : doctorId
    AlertRule "1" -- "0..*" RuleChangeLog : ruleId
    User "1" -- "0..*" RuleChangeLog : changedBy
    class RuleEngine {
        +runChecks(ctx)
        -evaluate(rule, ctx)
    }
    RuleEngine ..> AlertRule
    RuleEngine ..> RuleCheck
```

Sơ đồ chi tiết dưới đây dùng ký hiệu «module» cho các nhóm hàm TypeScript phía máy chủ. Thuộc tính được ghi trong các lớp dữ liệu. Các thao tác kiểm tra và xác nhận được ghi trong mô-đun chịu trách nhiệm thực hiện.

```mermaid
classDiagram
direction TB
class Confirmation {
    <<module>>
    +confirmOrder(where, itemId, doctorId, input)
}
class DraftCheck {
    <<module>>
    +checkDraft(tx, encounterId, itemId, requestedBy, encounterVersion)
    +refreshCheckedDrafts(tx, encounterId, doctorId, version, editedId)
}
class RuleEngine {
    <<module>>
    +runChecks(ctx)
}
class PrescriptionItem {
    UUID id
    Decimal dose
    PrescriptionItemStatus status
}
class RuleCheck {
    UUID id
    CheckStatus status
    Int encounterVersion
    String overrideReason
}
class RuleCheckResult {
    String ruleCode
    RuleOutcome outcome
}
Confirmation ..> DraftCheck : kiểm tra lại
DraftCheck ..> RuleEngine : đánh giá
Confirmation ..> PrescriptionItem : xác nhận
DraftCheck ..> RuleCheck : ghi kết quả
RuleCheck "1" -- "0..*" RuleCheckResult
```

Đơn nháp có thể chưa có dòng thuốc. Lần xác nhận kê thuốc có ít nhất một dòng. Ngừng thuốc có thể thao tác trên y lệnh hiện có và ghi lịch sử riêng.

## 3.6 Mô hình hóa hành vi

```mermaid
flowchart TD
    A[Bác sĩ nhập thay đổi y lệnh] --> B[Máy chủ kiểm tra tập thuốc dự kiến dùng]
    B --> C{Kiểm tra hoàn tất?}
    C -- Không --> D[Hiển thị lỗi và cho thử lại]
    D --> B
    C -- Có --> E{Có cảnh báo?}
    E -- Không --> H[Bác sĩ xác nhận]
    E -- Có --> F{Bác sĩ chọn}
    F -- Sửa --> A
    F -- Tiếp tục kê --> G[Nhập giải trình]
    G --> H
    H --> I{Dữ liệu còn khớp?}
    I -- Không --> B
    I -- Có --> J[Lưu y lệnh và kết quả trong giao dịch]
```

```mermaid
sequenceDiagram
    actor BS as Bác sĩ
    participant API as Máy chủ
    participant DB as PostgreSQL
    participant AI as Dịch vụ AI
    actor BN as Bệnh nhân
    BS->>API: Yêu cầu giải thích cho đơn đã xác nhận
    API->>DB: Lấy dữ liệu đơn và tham chiếu
    API->>AI: Gửi dữ liệu liên quan
    alt Thành công
        AI-->>API: Nội dung nháp
        API->>DB: Lưu chờ duyệt
        API-->>BS: Hiển thị bản nháp
        BS->>API: Duyệt nội dung đã kiểm tra
        API->>DB: Lưu bản duyệt
        BN->>API: Xem giải thích đơn của mình
        API->>DB: Kiểm tra chủ hồ sơ và bản duyệt
        API-->>BN: Trả nội dung đã duyệt
    else Dịch vụ AI lỗi
        API-->>BS: Báo thất bại và cho thử lại
    end
```

```mermaid
stateDiagram-v2
    state "Đang hiệu lực" as Active
    state "Đã kết thúc" as Ended
    state "Đã thay thế" as Replaced
    [*] --> Active: Đến thời điểm bắt đầu
    Active --> Ended: Ngừng hết hạn hoặc xuất viện
    Active --> Replaced: Y lệnh kế tiếp có hiệu lực
```

Hiệu lực y lệnh được xác định theo thời gian bắt đầu, thời gian kết thúc và lý do kết thúc. Thay đổi hiệu lực của một y lệnh không làm đổi trạng thái xác nhận của đơn lịch sử.

### Hoạt động đánh giá lại

```mermaid
flowchart TD
    A[Bác sĩ chọn đánh giá lại] --> B{Có y lệnh hiệu lực?}
    B -- Không --> C[Thông báo chưa có y lệnh]
    B -- Có --> D[Đọc hồ sơ và bộ luật hiện tại]
    D --> E[Chạy luật và lưu kết quả theo đợt]
    E --> F[Hiển thị cảnh báo hoặc dữ liệu còn thiếu]
```

### Trình tự kê đơn và giải trình

```mermaid
sequenceDiagram
    actor BS as Bác sĩ
    participant API as API
    participant RE as RuleEngine
    participant DB as PostgreSQL
    BS->>API: Gửi đơn nháp để kiểm tra
    API->>DB: Đọc dữ liệu và luật đang hoạt động
    API->>RE: Kiểm tra tập thuốc sau thay đổi
    RE-->>API: Kết quả và bằng chứng
    API->>DB: Lưu RuleCheck và Alert
    API-->>BS: Hiển thị kết quả
    opt Có cảnh báo và bác sĩ tiếp tục kê
        BS->>BS: Nhập lý do giải trình
    end
    BS->>API: Xác nhận với mã lần kiểm tra và khóa idempotency
    alt Dữ liệu đã đổi
        API-->>BS: Yêu cầu kiểm tra lại
    else Dữ liệu khớp
        API->>DB: Giao dịch lưu đơn y lệnh và giải trình
        API-->>BS: Trả đơn đã xác nhận
    end
```

### Trình tự tạm ngưng luật

```mermaid
sequenceDiagram
    actor QT as Quản trị viên
    participant API as API
    participant DB as PostgreSQL
    participant WS as Socket.IO
    actor BS as Ứng dụng bác sĩ
    QT->>API: Tạm ngưng phiên bản luật và gửi lý do
    API->>API: Kiểm tra quyền quản trị
    API->>DB: Giao dịch cập nhật luật và lưu RuleChangeLog
    DB-->>API: Xác nhận đã lưu
    API->>WS: Phát sự kiện luật tạm ngưng
    WS-->>BS: Hiển thị thông báo
    API-->>QT: Trả trạng thái mới
```

## 3.7 Thiết kế PostgreSQL

| Bảng | Thuộc tính chính |
|---|---|
| `users` | `id` PK, `role`, `username` (tùy chọn), `password_hash` (tùy chọn), `status` |
| `patients` | `id` PK, `user_id` FK → `users`, `patient_code`, `full_name` |
| `encounters` | `id` PK, `patient_id` FK → `patients`, `doctor_id` FK → `users`, `admitted_at`, `discharged_at` (tùy chọn), `admission_note` (tùy chọn), `version` (mặc định 0). Mỗi bệnh nhân có tối đa một đợt chưa xuất viện. |
| `diseases` | `id` PK, `code`, `name` |
| `allergens` | `id` PK, `code`, `name` |
| `medications` | `id` PK, `code`, `name`, `strength`, `active` |
| `ingredients` | `id` PK, `code`, `name` |
| `drug_groups` | `id` PK, `code`, `name` |
| `medication_ingredients` | `medication_id` PK FK → `medications`, `ingredient_id` PK FK → `ingredients` |
| `medication_groups` | `medication_id` PK FK → `medications`, `group_id` PK FK → `drug_groups` |
| `medication_allergens` | `medication_id` PK FK → `medications`, `allergen_id` PK FK → `allergens` |
| `patient_conditions` | `id` PK, `patient_id` FK → `patients`, `disease_id` FK → `diseases`, `recorded_at` |
| `patient_allergies` | `id` PK, `patient_id` FK → `patients`, `allergen_id` FK → `allergens`, `recorded_at` |
| `patient_medications` | `id` PK, `patient_id` FK → `patients`, `medication_id` FK → `medications`, `recorded_at`, `ended_at` (tùy chọn) |
| `diagnoses` | `id` PK, `encounter_id` FK → `encounters`, `disease_id` FK → `diseases`, `diagnosed_at` |
| `observations` | `id` PK, `encounter_id` FK → `encounters`, `type`, `value`, `unit`, `measured_at` |
| `prescriptions` | `id` PK, `encounter_id` FK → `encounters`, `doctor_id` FK → `users`, `status`, `confirmed_at` (tùy chọn), `idempotency_key` (tùy chọn), `request_hash` (tùy chọn) |
| `prescription_items` | `id` PK, `prescription_id` FK → `prescriptions`, `medication_id` FK → `medications`, `dose`, `dose_unit`, `route`, `schedule`, `started_at`, `ended_at` (tùy chọn), `end_reason` (tùy chọn), `ended_by` FK → `users` (tùy chọn), `replaces_item_id` FK → `prescription_items` (tùy chọn) |
| `alert_rules` | `id` PK, `code`, `version`, `category`, `condition`, `message`, `source_ref`, `active` |
| `rule_diseases` | `rule_id` PK FK → `alert_rules`, `disease_id` PK FK → `diseases` |
| `rule_checks` | `id` PK, `encounter_id` FK → `encounters`, `prescription_id` FK → `prescriptions` (tùy chọn), `trigger`, `requested_by` FK → `users`, `checked_at`, `status`, `context_snapshot`, `override_reason` (tùy chọn), `confirmed_by` FK → `users` (tùy chọn), `confirmed_at` (tùy chọn) |
| `alerts` | `id` PK, `rule_check_id` FK → `rule_checks`, `rule_id` FK → `alert_rules`, `message_snapshot`, `evidence` |
| `drug_references` | `id` PK, `medication_id` FK → `medications`, `content`, `source_ref`, `review_status` |
| `explanations` | `id` PK, `prescription_id` FK → `prescriptions`, `status`, `draft_content` (tùy chọn), `approved_content` (tùy chọn), `approved_by` FK → `users` (tùy chọn), `approved_at` (tùy chọn) |
| `treatment_advice` | `id` PK, `encounter_id` FK → `encounters`, `doctor_id` FK → `users`, `content`, `published_at` (tùy chọn) |
| `rule_change_logs` | `id` PK, `rule_id` FK → `alert_rules`, `changed_by` FK → `users`, `old_status`, `new_status`, `reason`, `changed_at` |

### Sơ đồ quan hệ thực thể

```mermaid
erDiagram
    USERS {
        uuid id PK
        string role
        string username "nullable"
        string password_hash "nullable"
        string status
    }
    PATIENTS {
        uuid id PK
        uuid user_id FK
        string patient_code
        string full_name
    }
    ENCOUNTERS {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamptz admitted_at
        timestamptz discharged_at "nullable"
        string admission_note "nullable"
        int version
    }
    DISEASES {
        uuid id PK
        string code
        string name
    }
    ALLERGENS {
        uuid id PK
        string code
        string name
    }
    MEDICATIONS {
        uuid id PK
        string code
        string name
        string strength
        bool active
    }
    INGREDIENTS {
        uuid id PK
        string code
        string name
    }
    DRUG_GROUPS {
        uuid id PK
        string code
        string name
    }
    MEDICATION_INGREDIENTS {
        uuid medication_id PK, FK
        uuid ingredient_id PK, FK
    }
    MEDICATION_GROUPS {
        uuid medication_id PK, FK
        uuid group_id PK, FK
    }
    MEDICATION_ALLERGENS {
        uuid medication_id PK, FK
        uuid allergen_id PK, FK
    }
    PATIENT_CONDITIONS {
        uuid id PK
        uuid patient_id FK
        uuid disease_id FK
        timestamptz recorded_at
    }
    PATIENT_ALLERGIES {
        uuid id PK
        uuid patient_id FK
        uuid allergen_id FK
        timestamptz recorded_at
    }
    PATIENT_MEDICATIONS {
        uuid id PK
        uuid patient_id FK
        uuid medication_id FK
        timestamptz recorded_at
        timestamptz ended_at "nullable"
    }
    DIAGNOSES {
        uuid id PK
        uuid encounter_id FK
        uuid disease_id FK
        timestamptz diagnosed_at
    }
    OBSERVATIONS {
        uuid id PK
        uuid encounter_id FK
        string type
        decimal value
        string unit
        timestamptz measured_at
    }
    PRESCRIPTIONS {
        uuid id PK
        uuid encounter_id FK
        uuid doctor_id FK
        string status
        timestamptz confirmed_at "nullable"
        uuid idempotency_key "nullable"
        string request_hash "nullable"
    }
    PRESCRIPTION_ITEMS {
        uuid id PK
        uuid prescription_id FK
        uuid medication_id FK
        decimal dose
        string dose_unit
        string route
        jsonb schedule
        timestamptz started_at
        timestamptz ended_at "nullable"
        string end_reason "nullable"
        uuid ended_by FK "nullable"
        uuid replaces_item_id FK "nullable"
    }
    ALERT_RULES {
        uuid id PK
        string code
        int version
        string category
        jsonb condition
        string message
        string source_ref
        bool active
    }
    RULE_DISEASES {
        uuid rule_id PK, FK
        uuid disease_id PK, FK
    }
    RULE_CHECKS {
        uuid id PK
        uuid encounter_id FK
        uuid prescription_id FK "nullable"
        string trigger
        uuid requested_by FK
        timestamptz checked_at
        string status
        jsonb context_snapshot
        string override_reason "nullable"
        uuid confirmed_by FK "nullable"
        timestamptz confirmed_at "nullable"
    }
    ALERTS {
        uuid id PK
        uuid rule_check_id FK
        uuid rule_id FK
        string message_snapshot
        jsonb evidence
    }
    DRUG_REFERENCES {
        uuid id PK
        uuid medication_id FK
        string content
        string source_ref
        string review_status
    }
    EXPLANATIONS {
        uuid id PK
        uuid prescription_id FK
        string status
        string draft_content "nullable"
        string approved_content "nullable"
        uuid approved_by FK "nullable"
        timestamptz approved_at "nullable"
    }
    TREATMENT_ADVICE {
        uuid id PK
        uuid encounter_id FK
        uuid doctor_id FK
        string content
        timestamptz published_at "nullable"
    }
    RULE_CHANGE_LOGS {
        uuid id PK
        uuid rule_id FK
        uuid changed_by FK
        bool old_status
        bool new_status
        string reason
        timestamptz changed_at
    }
    USERS ||--o| PATIENTS : user_id
    PATIENTS ||--o{ ENCOUNTERS : patient_id
    USERS ||--o{ ENCOUNTERS : doctor_id
    MEDICATIONS ||--o{ MEDICATION_INGREDIENTS : medication_id
    INGREDIENTS ||--o{ MEDICATION_INGREDIENTS : ingredient_id
    MEDICATIONS ||--o{ MEDICATION_GROUPS : medication_id
    DRUG_GROUPS ||--o{ MEDICATION_GROUPS : group_id
    MEDICATIONS ||--o{ MEDICATION_ALLERGENS : medication_id
    ALLERGENS ||--o{ MEDICATION_ALLERGENS : allergen_id
    PATIENTS ||--o{ PATIENT_CONDITIONS : patient_id
    DISEASES ||--o{ PATIENT_CONDITIONS : disease_id
    PATIENTS ||--o{ PATIENT_ALLERGIES : patient_id
    ALLERGENS ||--o{ PATIENT_ALLERGIES : allergen_id
    PATIENTS ||--o{ PATIENT_MEDICATIONS : patient_id
    MEDICATIONS ||--o{ PATIENT_MEDICATIONS : medication_id
    ENCOUNTERS ||--o{ DIAGNOSES : encounter_id
    DISEASES ||--o{ DIAGNOSES : disease_id
    ENCOUNTERS ||--o{ OBSERVATIONS : encounter_id
    ENCOUNTERS ||--o{ PRESCRIPTIONS : encounter_id
    USERS ||--o{ PRESCRIPTIONS : doctor_id
    PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : prescription_id
    MEDICATIONS ||--o{ PRESCRIPTION_ITEMS : medication_id
    USERS o|--o{ PRESCRIPTION_ITEMS : ended_by
    PRESCRIPTION_ITEMS o|--o| PRESCRIPTION_ITEMS : replaces_item_id
    ALERT_RULES ||--o{ RULE_DISEASES : rule_id
    DISEASES ||--o{ RULE_DISEASES : disease_id
    ENCOUNTERS ||--o{ RULE_CHECKS : encounter_id
    PRESCRIPTIONS o|--o{ RULE_CHECKS : prescription_id
    USERS ||--o{ RULE_CHECKS : requested_by
    USERS o|--o{ RULE_CHECKS : confirmed_by
    RULE_CHECKS ||--o{ ALERTS : rule_check_id
    ALERT_RULES ||--o{ ALERTS : rule_id
    MEDICATIONS ||--o{ DRUG_REFERENCES : medication_id
    PRESCRIPTIONS ||--o{ EXPLANATIONS : prescription_id
    USERS o|--o{ EXPLANATIONS : approved_by
    ENCOUNTERS ||--o{ TREATMENT_ADVICE : encounter_id
    USERS ||--o{ TREATMENT_ADVICE : doctor_id
    ALERT_RULES ||--o{ RULE_CHANGE_LOGS : rule_id
    USERS ||--o{ RULE_CHANGE_LOGS : changed_by
```

- Mỗi cặp mã luật và phiên bản là duy nhất. Thay đổi điều kiện chuyên môn tạo phiên bản mới.
- Y lệnh thay thế tham chiếu y lệnh cũ cùng đợt điều trị. Kiểm tra hiệu lực theo mốc thời gian để xây dựng tập thuốc dùng đồng thời.
- Lần đánh giá toàn đợt có thể liên kết trực tiếp với đợt điều trị. Lần kiểm tra khi xác nhận lưu kèm đơn và ảnh chụp dữ liệu sử dụng.
- Lý do tiếp tục kê phải gắn với đúng kết quả cảnh báo bác sĩ đã xem. Ghi lại người và thời điểm xác nhận.
- API bệnh nhân chỉ trả bản duyệt thuộc hồ sơ đã xác thực. Nhật ký và bằng chứng cảnh báo được giữ khi tạm ngưng luật.

### Ràng buộc xác nhận và giải trình

- `rule_checks.override_reason` bắt buộc có nội dung khi xác nhận tiếp với lần kiểm tra có cảnh báo. Cùng giao dịch, lưu `confirmed_by`, `confirmed_at` và liên kết tới đơn. Các cảnh báo bác sĩ đã xem được truy lại qua `alerts.rule_check_id`.
- Client tạo `idempotency_key` cho mỗi yêu cầu xác nhận và giữ khóa khi gửi lại. Ràng buộc duy nhất theo `doctor_id` và `idempotency_key`. API so sánh `request_hash` của nội dung đã chuẩn hóa. Cùng khóa và cùng nội dung trả đơn đã xác nhận, khác nội dung trả HTTP 409. Ràng buộc duy nhất và giao dịch xử lý yêu cầu đồng thời.
- `prescription_items.replaces_item_id` duy nhất khi có giá trị, tham chiếu dòng cũ trong cùng đợt. Khi thay thế, `ended_at` của dòng cũ bằng `started_at` của dòng mới. `end_reason` dùng `STOPPED`, `EXPIRED`, `DISCHARGED` hoặc `REPLACED` tùy nghiệp vụ. Hiệu lực tại thời điểm t được tính theo khoảng bắt đầu bao gồm, kết thúc loại trừ. Hạn dùng theo lịch đã kê được kiểm tra khi xác định hiệu lực.
- Mã trong danh mục và cặp `alert_rules(code, version)` là duy nhất. Các bảng ánh xạ dùng khóa chính ghép. `patients.user_id` duy nhất.

## 3.8 Thiết kế bộ máy luật và giám sát Dược cảnh giác

### 3.8.1 Kiến trúc bộ máy luật kiểm tra an toàn kê đơn

`alert_rules.condition` là JSONB theo cấu trúc có phiên bản và danh sách loại điều kiện cho phép. Máy chủ kiểm tra kiểu, đơn vị và mã danh mục khi nhập luật. Bộ máy luật chọn hàm đánh giá theo loại điều kiện. Mỗi lần chạy có kết quả khớp (`MATCHED`), không khớp (`NOT_MATCHED`) hoặc thiếu dữ liệu (`INSUFFICIENT_DATA`) cho từng luật. Lỗi thực thi được ghi riêng (`ERROR`). `rule_diseases` khai báo bệnh thí điểm áp dụng. Không có dòng liên kết nghĩa là luật dùng chung. Nếu có nhiều bệnh áp dụng, chỉ cần một mã xuất hiện trong chẩn đoán hoặc bệnh nền. Bệnh làm điều kiện chống chỉ định được khai báo riêng trong JSON.

Đối chiếu thuốc theo mã danh mục, hoạt chất hoặc nhóm dược lý qua các bảng ánh xạ. Dị ứng đối chiếu giữa `patient_allergies` và `medication_allergens`. Luật theo cân nặng đọc bản ghi `observations` mới nhất có `type = WEIGHT`, đơn vị chuẩn kg, thuộc đợt hiện tại và có thời điểm đo không muộn hơn lúc kiểm tra. Khi thiếu cân nặng hoặc không quy đổi được liều sang cùng đơn vị, trả thiếu dữ liệu. Khi tính tổng lượng dùng theo ngày, cộng các y lệnh hiệu lực có cùng hoạt chất nếu luật yêu cầu.

| Loại điều kiện | Cấu trúc JSONB minh họa | Cơ chế đánh giá |
|---|---|---|
| Dị ứng (`ALLERGY`) | `{"schemaVersion":1,"type":"ALLERGY"}` | Khớp tác nhân dị ứng trong tiền sử bệnh nhân với danh sách tác nhân có trong các thuốc dự kiến kê. |
| Trùng lặp (`DUPLICATE`) | `{"schemaVersion":1,"type":"DUPLICATE"}` | Phát hiện trùng lặp cùng biệt dược hoặc cùng hoạt chất giữa các y lệnh đang có hiệu lực đồng thời. |
| Cặp hoạt chất (`INGREDIENT_PAIR`) | `{"schemaVersion":1,"type":"INGREDIENT_PAIR","left":"metformin","right":"contrast_agent"}` | Phát hiện tương tác thuốc bất lợi khi cả hai hoạt chất xuất hiện trong danh sách dùng đồng thời. |
| Bệnh nền và nhóm thuốc (`DISEASE_GROUP`) | `{"schemaVersion":1,"type":"DISEASE_GROUP","disease":"R60","group":"CCB"}` | Cảnh báo nguy cơ khi bệnh nhân có mã chẩn đoán/bệnh nền (ví dụ Phù R60, Suy tim I50, Béo phì E66) phối hợp nhóm thuốc có nguy cơ làm nặng bệnh (nhóm chẹn kênh calci CCB). |
| Giới hạn theo cân nặng (`WEIGHT_LIMIT`) | `{"schemaVersion":1,"type":"WEIGHT_LIMIT","ingredient":"metformin","mgPerKgDay":40}` | Tính tổng liều mg/ngày của hoạt chất chia theo cân nặng kg đo gần nhất, cảnh báo khi vượt ngưỡng an toàn. |
| Giới hạn cận lâm sàng (`LAB_LIMIT`) | `{"schemaVersion":1,"type":"LAB_LIMIT","testKind":"GLUCOSE","ingredient":"gliclazide","minVal":3.9}` | Cảnh báo khi chỉ số xét nghiệm/sinh hiệu (như Glucose máu) chạm ngưỡng ranh giới nguy hiểm (≤ 3.9 mmol/L) khi kê thuốc có nguy cơ gây biến cố tương ứng (Sulfonylurea). |
| Kiểm tra chỉ định bắt buộc (`INDICATION_REQUIRED`) | `{"schemaVersion":1,"type":"INDICATION_REQUIRED","group":"SULFONYLUREA","requiredDisease":"E11"}` | Cảnh báo khi kê thuốc điều trị đặc hiệu (thuốc hạ đường huyết nhóm Sulfonylurea) nhưng hồ sơ đợt điều trị chưa ghi nhận chẩn đoán bệnh tương ứng (E11 Đái tháo đường típ 2). |

---

### 3.8.2 Giám sát Dược cảnh giác chủ động (Active Pharmacovigilance) và Phát hiện biến cố bất lợi (ADR)

Khác với các hệ thống cảnh báo đơn thuần chỉ kiểm tra tĩnh tại thời điểm nhập đơn (Static Screening), DACS4 tích hợp mô hình **Giám sát Dược cảnh giác chủ động (Active Pharmacovigilance / Longitudinal ADR Surveillance)**. Hệ thống liên tục liên kết dữ liệu đa nguồn trong suốt đợt điều trị nội trú:
1. **Y lệnh thuốc đang có hiệu lực (`active orders`):** Tên thuốc, nhóm dược lý, hoạt chất, liều dùng và thời gian dùng.
2. **Triệu chứng lâm sàng trong diễn biến bệnh (`progressNotes`):** Khai thác từ các ghi chép khám bệnh hàng ngày của bác sĩ điều trị.
3. **Chỉ số sinh hiệu và theo dõi cân nặng (`observations`):** Biến động cân nặng tăng đột ngột ($\ge 2$ kg) gợi ý hiện tượng tích dịch ngoại vi.

```mermaid
flowchart TD
    subgraph MultiSource["Dữ liệu lâm sàng đa nguồn"]
        O["Y lệnh thuốc hiệu lực<br/>(Amlodipine, Enalapril, Statin...)"]
        N["Ghi chú diễn biến hàng ngày<br/>(Triệu chứng: phù chân, ho khan, đau cơ...)"]
        W["Theo dõi cân nặng định kỳ<br/>(Gia tăng cân nặng >= 2kg)"]
    end

    MultiSource --> Engine{"Bộ máy Dược cảnh giác chủ động<br/>(Active PV Engine)"}
    
    Engine -->|Phát hiện tương thích Thuốc - Triệu chứng| Signal["Tín hiệu nghi ngờ ADR<br/>(Suspected ADR Signal)"]
    
    Signal --> AlertUI["Gắn cờ Cảnh giác & Khuyến cáo lâm sàng<br/>(Active Monitoring State)"]
    
    AlertUI --> DoctorAction{"Quyết định của Bác sĩ điều trị"}
    
    DoctorAction -->|Lựa chọn 1: Giảm liều| DoseRed["Giảm liều (10mg -> 5mg)<br/>Tiếp tục theo dõi đáp ứng"]
    DoctorAction -->|Lựa chọn 2: Ngưng / Đổi thuốc| StopMed["Ngưng CCB / Đổi sang ACEi hoặc ARB<br/>Triệt tiêu nguyên nhân gây ADR"]
    
    DoseRed --> KeepAlert["Cảnh báo DUY TRÌ ở mức Giám sát<br/>(Nhắc nhở kiểm tra đáp ứng lâm sàng)"]
    StopMed --> ClearAlert["Cảnh báo TỰ ĐỘNG TẮT<br/>(Khép vòng can thiệp an toàn dược)"]
```

#### Cơ sở Dược lý học và Lâm sàng của các mô hình ADR thí điểm

##### 1. Amlodipine (Nhóm Chẹn kênh Calci Dihydropyridine - DHP-CCB) và Phù ngoại vi (Peripheral/Ankle Edema)
* **Cơ chế dược lý:** Amlodipine ức chế dòng ion calci đi qua kênh calci phụ thuộc điện thế typ L trên màng tế bào cơ trơn mạch máu, gây dãn mạnh và chọn lọc hệ **tiểu động mạch trước mao mạch** (precapillary arteriolar vasodilation). Tuy nhiên, thuốc hầu như **không làm dãn tương xứng hệ tiểu tĩnh mạch sau mao mạch** (postcapillary venules).
* **Cơ chế bệnh sinh phù ngoại vi:** Sự mất cân bằng giữa dãn tiểu động mạch đến và không dãn tiểu tĩnh mạch đi làm gia tăng áp lực thủy tĩnh nội mao mạch (intracapillary hydrostatic pressure) tại lưới mao mạch ngoại vi, đặc biệt là ở các vị trí chịu tác động của trọng lực khi bệnh nhân đứng hoặc ngồi (mắt cá chân, mu bàn chân). Áp lực thủy tĩnh vượt quá áp lực keo huyết tương (oncotic pressure) đẩy nước và các chất điện giải từ lòng mạch thoát vào khoang kẽ (transudation), hình thành triệu chứng phù mềm ấn lõm ở chi dưới.
* **Đặc điểm phân biệt lâm sàng cốt lõi:**
  - Phù do CCB **không phải là phản ứng dị ứng qua trung gian miễn dịch (IgE)**.
  - Phù do CCB **không đi kèm hiện tượng giữ muối/nước toàn thân hay quá tải thể tích** (khác biệt hoàn toàn với phù do suy tim sung huyết hoặc suy thận mạn).
  - Vì cơ chế do mất cân bằng vận mạch tại chỗ chứ không do ứ trệ dịch tuần hoàn toàn thân, **thuốc lợi tiểu quai (như Furosemide) kém hiệu quả hoặc không có chỉ định điều trị phù do CCB**, ngược lại còn có nguy cơ gây tụt huyết áp và rối loạn điện giải.
* **Tính chất phụ thuộc liều (Dose-dependency):**
  Tần suất xuất hiện phù tỷ lệ thuận rõ rệt với liều dùng của Amlodipine:
  - Liều 2.5 mg/ngày: Tỷ lệ phù khoảng $1.5\% - 3\%$.
  - Liều 5 mg/ngày: Tỷ lệ phù khoảng $3\% - 5\%$.
  - Liều 10 mg/ngày: Tỷ lệ phù tăng vọt lên $10\% - 15\%$ (thậm chí cao hơn ở phụ nữ và người cao tuổi).
* **Chiến lược xử trí lâm sàng theo hướng dẫn của Bộ Y tế và Hiệp hội Tim mạch học (ESC / AHA):**
  1. *Bước 1 (Giảm liều):* Cân nhắc hạ liều Amlodipine từ 10mg xuống 5mg (hoặc 2.5mg). Cần lưu ý: Một số bệnh nhân nhạy cảm vẫn tiếp tục bị phù ở liều 5mg.
  2. *Bước 2 (Phối hợp hoặc Chuyển sang nhóm ACEi / ARB):* Thuốc ức chế men chuyển (ACEi như Enalapril, Perindopril) hoặc Chẹn thụ thể Angiotensin II (ARB như Losartan, Telmisartan) có tác dụng **dãn cả tiểu tĩnh mạch sau mao mạch**, giúp tái lập cân bằng áp lực thủy tĩnh mao mạch, từ đó làm giảm hoặc biến mất phù do CCB khi dùng phối hợp hoặc thay thế.
  3. *Bước 3 (Ngưng thuốc):* Nếu phù nhiều gây căng tức, ảnh hưởng sinh hoạt hoặc giảm tuân thủ điều trị, chỉ định ngừng hẳn Amlodipine và thay thế bằng nhóm thuốc hạ áp khác.

##### 2. Enalapril (Nhóm Ức chế men chuyển - ACEi) và Ho khan kéo dài
* **Cơ chế dược lý:** Men chuyển Angiotensin (ACE) đồng thời là enzym Kininase II có nhiệm vụ thoái giáng Bradykinin và Substance P tại đường hô hấp. Khi men này bị ức chế, Bradykinin và Substance P tích tụ tại niêm mạc phế quản, kích thích đầu mút dây thần kinh cảm giác C-fiber gây ho khan dai dẳng, không có đờm và không đáp ứng với thuốc giảm ho thông thường.
* **Xử trí lâm sàng:** Chuyển sang nhóm Chẹn thụ thể Angiotensin II (ARB như Losartan), nhóm này ức chế trực tiếp tại thụ thể $AT_1$ mà không can thiệp vào men chuyển nên không gây tích tụ Bradykinin.

##### 3. Atorvastatin (Nhóm ức chế HMG-CoA Reductase) và Tổn thương cơ / Đau mỏi cơ (SAMS)
* **Cơ chế dược lý:** Ức chế tổng hợp Cholesterol đồng thời làm suy giảm các sản phẩm trung gian của chu trình Mevalonate (như Coenzyme Q10 / Ubiquinone và Isoprenoids) trong ty thể sợi cơ, dẫn đến rối loạn chuỗi hô hấp tế bào và tổn thương màng sợi cơ.
* **Xử trí lâm sàng:** Định lượng men cơ Creatine Kinase (CK), đánh giá mức độ đau cơ, xem xét giảm liều, dùng cách ngày hoặc tạm ngưng statin.

##### 4. Gliclazid (Nhóm Sulfonylurea - SU) và Nguy cơ Hạ đường huyết cấp tính (Severe Hypoglycemia)
* **Cơ chế dược lý:** Gliclazid gắn chọn lọc vào thụ thể Sulfonylurea (SUR1) trên màng tế bào beta đảo tụy, đóng các kênh kali phụ thuộc ATP ($K_{ATP}$ channels), khử cực màng tế bào, mở kênh calci phụ thuộc điện thế làm tăng dòng $Ca^{2+}$ nội bào, kích thích giải phóng insulin.
* **Cơ chế bệnh sinh hạ đường huyết:** Quá trình kích thích bài tiết insulin của Sulfonylurea diễn ra **liên tục và độc lập với nồng độ glucose trong máu**. Do đó, khi đường huyết đã ở mức thấp ($\le 3.9$ mmol/L hay $\le 70$ mg/dL - ngưỡng cảnh báo lâm sàng theo hướng dẫn ADA/Bộ Y tế) hoặc khi bệnh nhân bỏ bữa/vận động gắng sức, thuốc tiếp tục thúc đẩy tế bào beta tiết insulin, đẩy nhanh quá trình thanh thải glucose khỏi tuần hoàn và ức chế tân tạo đường tại gan, dẫn đến **Hạ đường huyết cấp tính (Level 1/Level 2 Hypoglycemia)**.
* **Đặc điểm phân biệt lâm sàng cốt lõi:**
  - Hạ đường huyết do Sulfonylurea nguy hiểm hơn so với Metformin (Biguanide) vì Metformin không kích thích tiết insulin nội sinh (nguy cơ hạ đường huyết đơn độc rất thấp).
  - Tình trạng hạ đường huyết do SU có thể kéo dài dai dẳng (đặc biệt với dạng giải phóng biến đổi như Diamicron MR 60mg) do thời gian bán thải sinh học kéo dài và gắn kết mô tụy.
  - Nguy cơ đặc biệt nghiêm trọng khi kê cho bệnh nhân không có bệnh Đái tháo đường (sai chỉ định tuyệt đối), dễ dẫn đến lú lẫn, co giật, hôn mê và tổn thương vỏ não không phục hồi.
* **Chiến lược xử trí lâm sàng:**
  1. *Ngưng/Tạm hoãn y lệnh Gliclazid* ngay lập tức.
  2. *Quy tắc 15-15:* Cho bệnh nhân uống ngay 15g carbohydrate tác dụng nhanh (150ml nước hoa quả, 3 viên đường hoặc 150ml nước ngọt có ga).
  3. Đo lại đường huyết mao mạch sau 15 phút. Nếu vẫn $< 3.9$ mmol/L, lặp lại thêm 15g carbohydrate.
  4. Sau khi ổn định, rà soát lại phác đồ điều trị, xem xét giảm liều hoặc chuyển sang nhóm ít nguy cơ hạ đường huyết hơn (như ức chế DPP-4 hoặc SGLT2i).

---

### 3.8.3 Phân tích chuyên sâu tình huống: Bệnh nhân phù chân và Bác sĩ điều chỉnh liều Amlodipine về 5mg

Đây là tình huống thực tế thường gặp trong quá trình sử dụng hệ thống DACS4 và là trọng tâm giải trình chuyên môn trước Hội đồng đánh giá:

#### 1. Mô tả kịch bản diễn biến
* **Ban đầu:** Bệnh nhân tăng huyết áp đang dùng Amlodipine 10mg/ngày.
* **Diễn biến:** Bác sĩ khám buồng, ghi nhận trong ghi chú diễn tiến (`progressNotes`) từ khóa *"phù chân"* hoặc hệ thống phát hiện cân nặng bệnh nhân tăng $\ge 2$ kg do tích dịch.
* **Cảnh báo tức thời:** Hệ thống hiển thị cảnh báo đỏ nghi ngờ ADR: *"Phát hiện nghi ngờ ADR Dược cảnh giác: Phù ngoại vi do Amlodipine"*, kèm khuyến cáo: *"Xem xét giảm liều Amlodipine (xuống 5mg hoặc 2.5mg) hoặc chuyển đổi nhóm thuốc"*.
* **Bác sĩ xử trí:** Bác sĩ điều chỉnh y lệnh Amlodipine từ 10mg về 5mg/ngày và xác nhận đơn thuốc.
* **Hiện tượng quan sát:** Khi tải lại hồ sơ, hệ thống **vẫn hiển thị cờ Cảnh giác Dược**.

#### 2. Lý giải chuyên môn: Tại sao hệ thống vẫn duy trì cờ Cảnh giác khi đã hạ liều về 5mg?
1. **Duy trì Trạng thái Theo dõi Chủ động (Active Monitoring State):**
   - Việc hạ liều từ 10mg xuống 5mg là một **hành động can thiệp ban đầu (Intervention)**, hoàn toàn **chưa phải là bằng chứng xác nhận triệu chứng phù đã thoái lui trên cơ thể bệnh nhân**.
   - Về mặt dược lý và lâm sàng, ở liều 5mg người bệnh **vẫn có nguy cơ $3\% - 5\%$ tiếp tục bị phù**. Đồng thời, lượng dịch đã thoát vào mô kẽ cần thời gian (từ vài ngày đến 1–2 tuần) để tái hấp thu vào tuần hoàn.
   - Nếu hệ thống tự động tắt ngay cảnh báo khi bác sĩ vừa chọn liều 5mg, điều đó sẽ tạo ra ảo tưởng sai lệch rằng "nguy cơ đã được giải quyết hoàn toàn", khiến bác sĩ lơ là việc đánh giá lại triệu chứng phù trong các ngày nằm viện tiếp theo.
2. **Khác biệt cốt lõi giữa Kiểm tra tĩnh (Static Screening) và Giám sát cảnh giác động (Longitudinal Pharmacovigilance):**
   - *Kiểm tra tĩnh:* Chỉ so sánh liều 5mg với liều tối đa trong Dược thư (10mg) $\rightarrow$ Đạt yêu cầu $\rightarrow$ Không cảnh báo.
   - *Giám sát cảnh giác động của DACS4:* Liên kết `[Thuốc hiệu lực: Amlodipine]` với `[Triệu chứng thực tế: Phù chân]`. Chừng nào mối liên kết giữa *thuốc nghi ngờ* và *triệu chứng ADR* vẫn đang đồng thời tồn tại trong đợt điều trị, hệ thống **bắt buộc phải duy trì cờ cảnh giác** để hỗ trợ bác sĩ theo dõi sát diễn tiến.
3. **Cơ chế Đóng vòng biến cố (Closed-Loop ADR Resolution):**
   Cảnh báo nghi ngờ ADR của DACS4 chỉ tự động giải tỏa (tắt cảnh báo) khi thỏa mãn một trong các điều kiện sau:
   - **Y lệnh thuốc được Ngưng hẳn:** Bác sĩ chuyển y lệnh Amlodipine sang trạng thái `STOPPED` hoặc chuyển hẳn sang nhóm thuốc khác (ACEi/ARB).
   - **Triệu chứng lâm sàng được xác nhận đã hết:** Ghi chú diễn biến mới nhất của bác sĩ ghi nhận bệnh nhân đã hết phù (`"hết phù"`, `"không còn phù"`, `"phù thoái lui"`).

#### 3. Quy trình Bác sĩ giải trình y khoa (Clinical Override Workflow)
Khi hệ thống duy trì cảnh báo sau khi giảm liều về 5mg, quy trình chuẩn mực của bác sĩ điều trị trên DACS4 gồm:
1. Nhấp chọn **"Tiếp tục kê và giải trình"** trên giao diện xác nhận đơn.
2. Nhập nội dung giải trình chuyên môn:
   > *"Bệnh nhân xuất hiện phù ngoại vi nghi do Amlodipine 10mg. Đã xử trí hạ liều xuống 5mg/ngày. Tiếp tục theo dõi sát tình trạng phù mắt cá chân và cân nặng hàng ngày. Nếu sau 5 ngày triệu chứng phù không thoái lui, sẽ ngừng Amlodipine và chuyển sang Losartan 50mg/ngày."*
3. Hệ thống thực hiện đồng thời trong cùng một giao dịch cơ sở dữ liệu (`DATABASE TRANSACTION`):
   - Chấm dứt y lệnh cũ (10mg) với lý do `REPLACED`.
   - Tạo y lệnh mới (5mg) có hiệu lực từ thời điểm hiện tại.
   - Lưu vết mã cảnh báo, nội dung giải trình, định danh bác sĩ (`confirmed_by`) và mốc thời gian (`confirmed_at`) vào bảng `rule_checks` và `alerts`.
   - Dịch vụ AI (Llama 3/Qwen) khi tổng hợp hướng dẫn cho bệnh nhân sẽ diễn giải phù hợp: dặn dò bệnh nhân tiếp tục theo dõi độ sưng mắt cá chân sau khi đã giảm liều thuốc.

---

### 3.8.4 Phân biệt Chiến lược Xử trí ADR: Giảm liều vs Thay thế thuốc (Dose Reduction vs Drug Replacement)

Trong thực hành lâm sàng và Dược cảnh giác, không phải mọi phản ứng có hại (ADR) đều lập tức phải ngừng thuốc hay đổi sang thuốc khác. DACS4 thiết kế quy trình xử trí phân tầng theo mức độ nghiêm trọng:

```mermaid
flowchart TD
    ADR[Phát hiện tín hiệu / Nguy cơ ADR] --> Severity{Đánh giá mức độ<br/>nghiêm trọng}
    
    Severity -->|Nhẹ / Vừa, phụ thuộc liều<br/>VD: Phù mắt cá CCB, hạ đường nhẹ| Mild[Chiến lược: GIẢM LIỀU<br/>Adjust / Reduce Dose]
    Severity -->|Nghiêm trọng / Chống chỉ định<br/>VD: Sốc tim, tụt đường huyết cấp| Severe[Chiến lược: THAY THẾ / NGỪNG<br/>Replace Drug / Stop Order]
    
    Mild --> UI_Adjust["Thao tác: 'Điều chỉnh / Giảm liều'<br/>- Khóa cố định tên thuốc<br/>- Nút bấm nhanh 'Giảm 50% liều'<br/>- Giữ liên tục phác đồ chính"]
    Severe --> UI_Replace["Thao tác: 'Thay thế thuốc khác' / 'Ngừng'<br/>- Chọn nhóm dược lý thay thế<br/>- Ngắt hẳn căn nguyên gây độc"]
    
    UI_Adjust --> CheckAgain["Tự động chạy lại Bộ máy kiểm tra an toàn<br/>Yêu cầu giải trình lâm sàng theo dõi đáp ứng"]
    UI_Replace --> CheckAgain
```

1. **Nhóm ADR nhẹ hoặc vừa, có tính chất phụ thuộc liều (Dose-dependent):**
   * *Ví dụ lâm sàng:* Phù mắt cá chân nhẹ do Amlodipine 10mg, hạ đường huyết thoáng qua do Sulfonylurea 60mg khi giảm ăn, ho khan mức độ nhẹ khi dùng Enalapril.
   * *Chiến lược:* **Ưu tiên Giảm liều** (từ 10mg xuống 5mg hoặc 2.5mg; từ 60mg xuống 30mg) hoặc giãn khoảng cách dùng, tiếp tục theo dõi đáp ứng lâm sàng. Giảm liều giúp duy trì hiệu quả hạ áp / hạ đường huyết của phác đồ chính mà không làm xáo trộn điều trị.
   * *Hỗ trợ trên giao diện DACS4:* Bác sĩ bấm nút **"Điều chỉnh / Giảm liều"** (`ADJUST_DOSE`) trên y lệnh đang hiệu lực. Biểu mẫu tự động khóa trường chọn thuốc (tránh chọn nhầm biệt dược khác), hiển thị thông báo hướng dẫn xử trí ADR, và tích hợp nút bấm nhanh **"Giảm 50% liều hiện tại"** (ví dụ tự động chia đôi liều từ 1 viên xuống 0.5 viên).
2. **Nhóm ADR nghiêm trọng, đe dọa tính mạng hoặc Chống chỉ định tuyệt đối:**
   * *Ví dụ lâm sàng:* Bệnh nhân sốc tim hoặc hẹp van động mạch chủ nặng (chống chỉ định Amlodipine); đường huyết tụt sâu $\le 3.9$ mmol/L kèm triệu chứng thần kinh thực vật (vã mồ hôi, lú lẫn, co giật) khi dùng Gliclazid; phản ứng phản vệ dị ứng thuốc.
   * *Chiến lược:* **Ngừng khẩn cấp hoặc Thay thế sang nhóm thuốc khác**.
   * *Hỗ trợ trên giao diện DACS4:* Bác sĩ bấm **"Thay thế thuốc khác"** (`REPLACE_DRUG`) để chọn sang nhóm thuốc có cơ chế an toàn hơn (ví dụ thay CCB bằng ARB; thay Sulfonylurea bằng Ức chế DPP-4 / SGLT2i) hoặc bấm **"Ngừng y lệnh"** kèm lý do kết thúc.

---

### 3.8.5 Cơ chế Quản trị Luật An toàn Động (Dynamic Rule Engine without Code Modification)

Một ưu điểm kiến trúc nổi bật của DACS4 so với các hệ thống mã hóa cứng (hard-coded) là **Toàn bộ bộ máy luật kiểm tra an toàn được vận hành hoàn toàn động dựa trên cấu hình cơ sở dữ liệu**:

1. **Khả năng mở rộng không cần can thiệp mã nguồn:**
   * Quản trị viên (Admin) hoặc Dược sĩ phụ trách Cảnh giác Dược có thể thêm mới, cập nhật tham số hoặc tạm ngưng bất kỳ luật nào ngay trên giao diện web tại mục **"Quản lý bộ luật cảnh báo"**.
   * Hệ thống không yêu cầu sửa code TypeScript, không cần biên dịch lại (build) và không cần khởi động lại máy chủ (zero-downtime rule updates).
2. **Các dạng luật động được hỗ trợ:**
   * `INGREDIENT_PAIR`: Cặp tương tác bất lợi giữa hai hoạt chất (ví dụ Enalapril + Losartan).
   * `WEIGHT_LIMIT`: Giới hạn liều theo thể trạng thực tế (mg/kg/ngày).
   * `DISEASE_GROUP`: Cảnh báo bệnh nền - nhóm thuốc (chống chỉ định / thận trọng theo mã ICD-10).
   * `LAB_LIMIT`: Giới hạn chỉ số cận lâm sàng / sinh hiệu (như Glucose $\le 3.9$ mmol/L, Creatinine / eGFR trong suy thận).
   * `INDICATION_REQUIRED`: Kiểm tra chỉ định bắt buộc (kê thuốc hạ đường huyết Sulfonylurea bắt buộc phải có chẩn đoán ĐTĐ `E11`).
   * `ALLERGY`, `DUPLICATE`, `RECONCILE`: Đối chiếu dị ứng, trùng lặp điều trị và thuốc tại nhà chưa đối chiếu.
3. **Kiểm soát tính toàn vẹn và Nhật ký kiểm toán (Audit Trail):**
   * Mọi thao tác tạo mới, sửa đổi tham số (ngưỡng min/max, căn cứ tham chiếu) hoặc tạm ngưng/kích hoạt lại luật đều bắt buộc phải nhập **Lý do thay đổi**.
   * Hệ thống tự động ghi nhật ký bất biến vào bảng `rule_change_logs` (lưu vết mã luật, phiên bản, trạng thái cũ/mới, lý do, người thực hiện và thời điểm).
   * Đồng thời, hệ thống phát tín hiệu qua WebSocket (Socket.IO) thông báo tức thời cho toàn bộ bác sĩ đang đăng nhập biết bộ luật vừa có sự thay đổi.

---

### 3.8.6 Bộ câu hỏi - trả lời chuyên môn phục vụ Bảo vệ Đồ án tốt nghiệp

Bảng dưới đây chuẩn bị sẵn các câu hỏi phản biện chuyên sâu mà Hội đồng giám khảo (đặc biệt là giảng viên chuyên ngành Công nghệ phần mềm y tế và Dược lâm sàng) thường đặt ra:

| STT | Câu hỏi phản biện của Hội đồng | Hướng trả lời chuẩn xác về Y khoa và Kỹ thuật phần mềm |
|---|---|---|
| **Q1** | *Tại sao bác sĩ đã thực hiện theo đúng khuyến cáo của phần mềm là hạ liều Amlodipine về 5mg mà khi tải lại hệ thống vẫn hiển thị cờ cảnh giác?* | **Trả lời:** Đây là thiết kế có chủ đích theo nguyên lý **Cảnh giác Dược chủ động (Active Pharmacovigilance)**. Việc giảm liều là can thiệp bước đầu chứ không đồng nghĩa với việc triệu chứng phù đã thoái lui ngay trên lâm sàng. Ở liều 5mg, tỷ lệ bệnh nhân bị phù vẫn là $3\% - 5\%$. Hệ thống giữ cờ cảnh giác ở trạng thái *Giám sát chủ động (Active Monitoring State)* để nhắc nhở bác sĩ tiếp tục theo dõi sát đáp ứng trong các ngày nằm viện tiếp theo, tránh bẫy "bỏ quên theo dõi ADR". Cảnh báo chỉ tự động tắt khi bác sĩ ngưng hẳn Amlodipine (chuyển sang nhóm ACEi/ARB) hoặc diễn tiến bệnh án ghi nhận bệnh nhân đã hết phù. |
| **Q2** | *Cơ chế phát hiện biến cố có hại của thuốc (ADR) trong DACS4 khác biệt như thế nào so với các hệ thống HIS/EMR thông thường?* | **Trả lời:** Đa số các hệ thống HIS thông thường chỉ thực hiện *Kiểm tra tĩnh (Static Screening)* dựa trên danh mục thuốc (chống chỉ định, tương tác cặp thuốc, liều trần). DACS4 nâng cấp lên mô hình *Giám sát dọc theo thời gian (Longitudinal ADR Surveillance)*: Kết hợp đồng thời 3 luồng dữ liệu thời gian thực gồm: Y lệnh thuốc đang dùng (`orders`), triệu chứng trong diễn tiến lâm sàng do bác sĩ ghi nhận (`progressNotes`), và biến động chỉ số cân nặng/sinh hiệu (`observations`). Nhờ đó, hệ thống phát hiện sớm các tín hiệu ADR ngay khi triệu chứng vừa xuất hiện trong buồng bệnh. |
| **Q3** | *Tại sao không để hệ thống tự động tắt cảnh báo khi giảm liều để bác sĩ đỡ bị "mệt mỏi vì cảnh báo" (Alert Fatigue)?* | **Trả lời:** DACS4 giải quyết bài toán Alert Fatigue bằng cách **phân cấp cảnh báo và cơ chế giải trình lưu vết một lần**: Khi bác sĩ giảm liều và nhập giải trình lâm sàng, đơn thuốc vẫn được duyệt hợp lệ và lưu vào bệnh án mà không bị chặn (soft alert). Tuy nhiên, cờ chỉ báo trạng thái trên hồ sơ vẫn được giữ ở dạng thẻ thông tin (badge/tag) để điều dưỡng và bác sĩ phiên trực sau nắm được bệnh nhân đang có một phản ứng có hại đang được theo dõi. Tự động xóa cảnh báo khi thuốc nghi ngờ vẫn còn trong cơ thể là vi phạm nguyên tắc an toàn người bệnh (Patient Safety). |
| **Q4** | *Nếu bệnh nhân bị phù do Suy tim (I50) hoặc Béo phì (E66) thì hệ thống xử lý như thế nào so với phù do Amlodipine đơn thuần?* | **Trả lời:** Hệ thống có 2 cơ chế phối hợp: (1) **Bộ máy luật quy tắc (Rule Engine):** Có sẵn luật `DISEASE_GROUP` phát hiện chống chỉ định/thận trọng tương tác giữa bệnh nền Suy tim (`I50`) hoặc Béo phì (`E66`) với nhóm thuốc Chẹn kênh Calci (`CCB`), cảnh báo nguy cơ ứ dịch nặng; (2) **Giám sát lâm sàng:** Khi bệnh nhân tăng $\ge 2$ kg kết hợp diễn biến có triệu chứng phù và đang dùng Amlodipine, hệ thống cảnh báo nguy cơ phối hợp cả tích dịch do bệnh lý nền và tác dụng giãn mạch của thuốc, khuyến cáo bác sĩ siêu âm tim hoặc đánh giá lại chức năng tâm thu thất trái trước khi tiếp tục dùng CCB. |
| **Q5** | *Khi bệnh nhân đo đường huyết bị tụt (≤ 3.9 mmol/L) hoặc chưa có chẩn đoán ĐTĐ mà bác sĩ kê Gliclazid (Sulfonylurea) thì hệ thống cảnh báo ở đâu?* | **Trả lời:** Hệ thống thiết lập **2 tầng bảo vệ kép**: <br/>1. **Tầng Bộ máy luật kiểm tra đơn thuốc (Prescription Rule Engine):** Luật `SU_HYPOGLYCEMIA_GLUCOSE` thuộc loại `LAB_LIMIT` chặn ngay tại màn hình duyệt y lệnh nếu Glucose máu đo gần nhất $\le 3.9$ mmol/L, và luật `ANTIDIABETIC_INDICATION` thuộc loại `INDICATION_REQUIRED` cảnh báo nếu hồ sơ đợt điều trị chưa có mã chẩn đoán Đái tháo đường (`E11`). Bác sĩ buộc phải nhập lý do giải trình lâm sàng mới có thể tiếp tục. <br/>2. **Tầng Giám sát Dược cảnh giác chủ động (Active PV):** Tại giao diện Tổng quan bệnh nhân (`ClinicalOverview`) và bảng Ngữ cảnh (`PatientContext`), hệ thống đối chiếu thuốc đang dùng với diễn biến bệnh (`progressNotes`: có triệu chứng tụt đường, vã mồ hôi, bủn rủn) hoặc chỉ số cận lâm sàng để hiển thị cờ cảnh báo đỏ nguy cơ hạ đường huyết cấp tính và hướng dẫn bù carbohydrate khẩn cấp theo quy tắc 15-15 của ADA/Bộ Y tế. |
| **Q6** | *Tại sao cần phân biệt nghiêm ngặt giữa Chống chỉ định (mục 4.3 SmPC/Dược thư) và Tác dụng phụ (ADR) trong mô hình sinh nội dung AI cho bệnh nhân?* | **Trả lời:** Chống chỉ định là các tình trạng bệnh nhân **tuyệt đối không được dùng thuốc** vì nguy cơ tử vong hoặc biến chứng đe dọa tính mạng (ví dụ Amlodipine bị chống chỉ định tuyệt đối ở bệnh nhân Sốc tim, Hẹp van động mạch chủ nặng, Hạ huyết áp nặng). Tác dụng phụ là các phản ứng không mong muốn có thể xảy ra khi dùng đúng liều (như phù mắt cá chân). Nếu AI ảo giác hoặc nhầm lẫn hai khái niệm này, bệnh nhân có thể hiểu nhầm rằng thuốc được dùng để chữa sốc tim hoặc xem sốc tim chỉ là tác dụng phụ thông thường, dẫn tới hậu quả y khoa khôn lường. Hệ thống DACS4 đã thiết kế prompt kỹ thuật y tế nghiêm ngặt và cơ chế bác sĩ duyệt trước (`APPROVED`) để đảm bảo không một nội dung sai sót y học nào đến tay người bệnh. |
| **Q7** | *Hệ thống xử lý thế nào khi diễn biến bệnh nhân ghi nhận "đã hết phù" hoặc thoái lui triệu chứng?* | **Trả lời:** DACS4 sử dụng cơ chế **Đánh giá thoái lui triệu chứng theo dòng thời gian (Chronological Symptom Resolution)**. Thay vì chỉ tìm kiếm từ khóa tĩnh trong toàn bộ lịch sử (gây ra tình trạng "hết phù" vẫn bị cảnh báo "phù"), hệ thống duyệt diễn tiến lâm sàng theo thứ tự mới nhất đến cũ nhất. Khi ghi chú diễn biến mới nhất ghi nhận các cụm từ thoái lui (`"hết phù"`, `"không còn phù"`, `"phù thoái lui"`...) mà không kèm mô tả phù mới, hệ thống tự động nhận diện phản ứng ADR đã được kiểm soát thành công, dỡ bỏ cờ cảnh báo nghi ngờ ADR trên giao diện tổng quan và hiển thị chỉ báo trạng thái màu xanh `✅ Đã ghi nhận hết phù`. |
| **Q8** | *Tại sao khi bàn giao bệnh nhân giữa các bác sĩ, hệ thống yêu cầu bác sĩ tiếp nhận phải "Kiểm tra lại" trước khi xác nhận y lệnh?* | **Trả lời:** Đây là yêu cầu cốt lõi về **Trách nhiệm pháp lý y khoa và Tính toàn vẹn của kết quả kiểm tra (Medical Accountability & Idempotency)**. Bác sĩ B không thể ký duyệt y lệnh dựa trên kết quả kiểm tra an toàn do Bác sĩ A thực hiện trước đó, vì trong khoảng thời gian bàn giao, tình trạng bệnh nhân, sinh hiệu, hoặc các y lệnh khác có thể đã thay đổi. Máy chủ DACS4 kiểm soát chặt chẽ bằng cách gắn định danh bác sĩ (`requestedBy: doctorId`) trong bảng `rule_checks` và bảng đơn thuốc `prescriptions`. Giao diện tự động phát hiện sự không trùng khớp về bác sĩ để hướng dẫn bác sĩ tiếp nhận bấm "Kiểm tra lại", đảm bảo kết quả an toàn được thẩm định trực tiếp bởi chính bác sĩ chịu trách nhiệm điều trị hiện tại. |
| **Q9** | *Tại sao việc đồng bộ xóa bản ghi cân nặng trong Cơ sở dữ liệu lại mang ý nghĩa sống còn trong dược lâm sàng?* | **Trả lời:** Trong dược lâm sàng, nhiều loại thuốc được hiệu chỉnh liều theo cân nặng thực tế ($mg/kg$ hoặc $mg/kg/ngày$), đặc biệt ở bệnh nhân cao tuổi, suy tim hoặc đái tháo đường (ví dụ Metformin tối đa $35 mg/kg/ngày$). Nếu điều dưỡng hoặc bác sĩ nhập sai cân nặng (ví dụ gõ nhầm 176 kg thay vì 76 kg) rồi bấm xóa dòng sinh hiệu, nếu hệ thống chỉ xóa bảng hiển thị `observations` mà không xóa bản ghi trong bảng tính toán `weight_observations`, bộ máy kiểm tra liều sẽ tiếp tục đọc nhầm giá trị sai lệch đó, dẫn tới tính sai liều trần hoặc bỏ lọt cảnh báo quá liều. DACS4 áp dụng cơ chế xóa đồng bộ trong cùng một transaction cơ sở dữ liệu để đảm bảo mọi phép kiểm tra liều luôn sử dụng đúng giá trị thể trạng thực tế của người bệnh. |
| **Q10** | *Tại sao trên giao diện xử trí y lệnh đang dùng, hệ thống phân tách riêng hai nút "Điều chỉnh / Giảm liều" và "Thay thế thuốc khác"?* | **Trả lời:** Đây là điểm tối ưu hóa xuất phát từ thực tế Dược lâm sàng: <br/>- **Điều chỉnh / Giảm liều (`ADJUST_DOSE`):** Áp dụng cho các biến cố ADR nhẹ hoặc vừa có tính chất phụ thuộc liều (Dose-dependent ADR). Việc giữ cố định tên thuốc và cung cấp công cụ giảm liều nhanh (ví dụ nút "Giảm 50% liều") giúp bác sĩ thao tác chính xác, không lo click nhầm sang thuốc khác, duy trì được mục tiêu điều trị nền của bệnh nhân. <br/>- **Thay thế thuốc khác (`REPLACE_DRUG`):** Dành riêng cho tình huống ADR nghiêm trọng hoặc chống chỉ định tuyệt đối, khi đó việc duy trì hoạt chất cũ không còn an toàn và bắt buộc phải chuyển sang nhóm dược lý khác. |
| **Q11** | *Khi bệnh viện có thêm phác đồ mới hoặc quy định mới của Bộ Y tế, Quản trị viên có thể thêm luật cảnh báo mới mà không cần can thiệp code không?* | **Trả lời:** **Có, hoàn toàn cấu hình động 100% trên giao diện quản trị.** Bộ máy luật của DACS4 sử dụng mô hình cấu trúc JSONB đa hình (polymorphic condition schema) được định nghĩa và kiểm thực bằng Zod. Admin hoặc Dược sĩ lâm sàng có thể tạo mới luật tương tác cặp hoạt chất, luật liều theo cân nặng, luật bệnh nền - nhóm thuốc, luật giới hạn cận lâm sàng (Glucose, Creatinine...), và luật kiểm tra chỉ định theo mã ICD-10 ngay trên web. Mọi thay đổi có hiệu lực tức thời mà không cần can thiệp backend, không cần recompile và không cần khởi động lại máy chủ. |
| **Q12** | *Hệ thống DACS4 đã đáp ứng các quy chuẩn Dược cảnh giác của Bộ Y tế (Thông tư 30/2020/TT-BYT) như thế nào và có thể mở rộng tính năng gì tiếp theo?* | **Trả lời:** DACS4 đáp ứng đầy đủ các tiêu chuẩn trọng yếu của Thông tư 30/2020/TT-BYT về dược lâm sàng trong bệnh viện: (1) Kiểm tra an toàn trước khi cấp phát/thực hiện y lệnh; (2) Giám sát chủ động phát hiện ADR trong suốt đợt điều trị nội trú; (3) Bắt buộc giải trình lâm sàng khi vượt rào cảnh báo (Override Reason) với cơ chế lưu vết bất biến. <br/>**Hướng mở rộng chuyên sâu:** (a) Tích hợp **Mẫu Báo cáo ADR theo Quyết định 1088/QĐ-BYT** để bác sĩ bấm 1 chạm xuất báo cáo gửi Trung tâm DI & ADR Quốc gia; (b) **Bảng thống kê tỷ lệ vượt cảnh báo (Override Analytics)** giúp Hội đồng Dược và Điều trị đánh giá mức độ Alert Fatigue để tối ưu hóa bộ luật. |

---

## 3.9 Nguồn tham khảo và phạm vi triển khai

Đề cương ĐACS4 là căn cứ chọn Electron, React, Node.js, PostgreSQL, Socket.IO và AI. Có thể triển khai theo thứ tự hồ sơ, kê đơn và cảnh báo, sau đó tạm ngưng luật và giải thích AI.

Tham khảo các văn bản pháp lý và nguồn dữ liệu y văn chuẩn quốc gia:
1. Nghiệp vụ chỉ định và sử dụng thuốc theo Điều 3 và Điều 4 của [Thông tư 23/2011/TT-BYT trên Công báo Chính phủ](https://congbao.chinhphu.vn/van-ban/thong-tu-so-23-2011-tt-byt-11566.htm).
2. Hướng dẫn Giám sát Dược cảnh giác và Báo cáo phản ứng có hại của thuốc (ADR) - Trung tâm Cảnh giác Dược Quốc gia ([canhgiacduoc.org.vn](http://canhgiacduoc.org.vn)).
3. Dược thư Quốc gia Việt Nam (Bộ Y tế) - Chuyên luận Amlodipine, Enalapril, Atorvastatin, Metformin.
4. Hướng dẫn chẩn đoán và điều trị Tăng huyết áp và Đái tháo đường típ 2 (Quyết định số 3192/QĐ-BYT và Quyết định số 5481/QĐ-BYT của Bộ Y tế).
5. Khuyến cáo ESC/ESH về Quản lý Tăng huyết áp và Điều trị biến cố phù do thuốc chẹn kênh calci (European Heart Journal).
