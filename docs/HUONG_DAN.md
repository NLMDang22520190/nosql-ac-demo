# Hướng dẫn dùng demo cho thành viên nhóm

Tài liệu này dành cho người chưa từng mở demo. Đọc xong bạn biết mỗi màn hình làm gì, đi theo thứ tự nào, và nói gì khi trình bày.

Demo minh họa bài báo NIST IR 8504 (*Access Control on NoSQL Databases*). Ý chính của bài: dữ liệu NoSQL có thể vẽ thành một cây tối đa 5 tầng (hoặc một đồ thị có hướng nếu là graph), rồi quyền truy cập được gắn lên các nút của cây đó. Demo cho bạn bấm vào cây, tạo luật, và xem hệ thống quyết định ra sao.

## Chạy demo

Cần Node.js 18 trở lên.

```bash
npm install
npm run dev
```

Mở http://127.0.0.1:5173.

## Toàn cảnh

![Luồng demo](img/luong-demo.svg)

Cột bên trái của trang là năm bước trên. Đi lần lượt từ 1 đến 5 là đủ để kể trọn câu chuyện. Ba mục "Minh họa thêm" bên dưới dùng được sau khi bạn đã có luật.

## Ba khái niệm cần biết trước khi bấm

### Tầng

Bài báo chia dữ liệu NoSQL thành các tầng cố định. Key-value có 4 tầng, wide-column và document có 5 tầng.

| Tầng | Key-value | Wide-column | Document |
|---|---|---|---|
| 1 | Database | Database | Database |
| 2 | Table | Column family | Collection |
| 3 | Key | Row | Document |
| 4 | Value | Column ID | Field |
| 5 | không có | Value | Value |

Graph không chia tầng. Bài dùng đồ thị có hướng gồm nút và cạnh.

Hình dưới cho thấy một đoạn JSON của mẫu Document biến thành cây thế nào. Màu của chữ khớp với màu của nút. Tầng của một nút phụ thuộc vào việc nó lồng sâu bao nhiêu trong JSON.

![JSON sang tầng](img/json-sang-tang.svg)

### Chủ thể và đối tượng

Chủ thể là người dùng (An, Bình, Chi, Dũng). Đối tượng là thứ họ muốn truy cập (báo cáo, bảng lương). Bài báo giả định cả hai đều nằm trong chính cơ sở dữ liệu NoSQL, nên trên cùng một cây bạn sẽ thấy phòng ban chứa người dùng (`phong_*`) và bộ phận chứa tệp (`bophan_*`) nằm cạnh nhau dưới cùng một collection công ty. Chấm xanh dương bên phải nút là phía chủ thể, chấm cam là phía đối tượng.

### Luật và quyền kế thừa

Một luật nói: chủ thể thuộc nút A được làm hành động X với đối tượng thuộc nút B, trong database D. Bài chỉ có luật cho phép (mục 3.2.2 và 3.2.3), không có luật cấm. Chỉ cần một nút mỗi bên. Quyền gán ở nút cha tự áp dụng cho mọi nút con, nên không phải gán lại từng tệp.

![Kế thừa quyền](img/ke-thua-quyen.svg)

Trong hình, luật R2 gán cho nút `nhom_kiemtoan` và nút `chinhanh_HN`. Chi nằm dưới `nhom_kiemtoan`, hai tệp nằm dưới `chinhanh_HN`, nên Chi đọc và ghi được cả hai mà không cần luật riêng. Tệp của `chinhanh_HCM` nằm ngoài luật nên chưa được cấp.

Với graph, "thuộc về" nghĩa là đi tới được qua cạnh. An đi qua cạnh `in` tới NhomThue, rồi `works for` tới PhongKeToan. Cạnh `can read` (hoặc `can write`, `can delete`) chính là luật cho phép nằm trong dữ liệu (Fig. 10 của bài).

## Từng màn hình

### 1. Nạp dữ liệu

Bấm một trong năm mẫu: Document, Key-value, Wide-column, Graph và Federation. Bốn mẫu đầu cùng kể một câu chuyện (công ty A, phòng Kế toán, bộ phận Tài chính) để so sánh được. Federation là ví dụ của Phụ lục A, chỉ để xem.

Bên dưới bạn thấy:

- Hệ thống nhận ra loại nào, kèm các căn cứ. Ví dụ Document được nhận ra vì collection `CongTyA` chứa một mảng đối tượng (mỗi phòng ban hoặc bộ phận là một document).
- Đoạn mã thật trong `detect.ts` đưa ra kết luận, dòng đó được tô vàng.
- Bảng chọn vùng chứa chủ thể và vùng chứa đối tượng. Mẫu có sẵn đã chọn đúng, bạn chỉ cần đổi khi muốn thử.

Có thể chọn lại loại bằng tay để thấy dữ liệu bị dựng thành cây khác đi thế nào, nhưng kết quả thường vô nghĩa nếu chọn sai loại.

### 2. Cây hoặc đồ thị

Hình bên trái vẽ cây từ trên xuống: gốc ở trên, mỗi tầng là một dải ngang có tên tầng ở bên trái. Graph vẽ thành đồ thị, cột bên phải là các đơn vị lớn nhất.

Khung hình có thanh công cụ ở góc trên bên phải: dấu cộng và trừ để phóng to, thu nhỏ, "Vừa khung" để thu cả cây hoặc đồ thị vào khung xem toàn bộ, "100%" để về kích thước thật. Có thể giữ Ctrl và lăn chuột để phóng to tại chỗ con trỏ, và kéo thả để di chuyển.

Bảng điều khiển bên phải thu gọn được bằng nút "Thu gọn" ở đầu bảng, để hình chiếm cả màn hình. Bấm "Mở bảng" để mở lại.

Dải chú giải ngay dưới hình giải thích các ký hiệu. Với cây:

- Chấm xanh dương ở góc phải nút: nút thuộc vùng chủ thể (người dùng).
- Chấm cam: nút thuộc vùng đối tượng (tệp, dữ liệu).
- Thanh màu trên đầu nút: màu của tầng, đậm là tầng nông, nhạt là tầng sâu.

Ở bước 4 và 5, chú giải có thêm các màu của luật và của đường đi (viền xanh dương, viền cam, nền lục, nền nhạt cho nút kế thừa).

Bấm một nút để xem tầng, đường dẫn JSON của nó và chuỗi nút cha mà nó thừa hưởng quyền. Nếu dữ liệu sâu hơn 5 tầng, phần dưới bị gộp thành một Value và có cảnh báo, đúng với hạn chế bài nêu.

### 3. Giải thích cách chia

Màn hình này trả lời câu "tại sao dữ liệu lại chia thành tầng như vậy". Bấm Bước tiếp, mỗi bước tạo một nút:

- Nút mới sáng lên trên hình, nút chưa tạo còn mờ.
- Ô JSON tô vàng đúng đoạn đang được đọc.
- Khung mã tô vàng đúng dòng trong `build.ts` vừa chạy.
- Dòng chữ vàng cho biết nút nào được tạo ở tầng mấy.

Bảng cuối trang liệt kê mọi đường dẫn JSON và tầng của nó. Bấm một hàng để nhảy tới bước đó. Có nút "Chạy tự động" nếu muốn xem liền một mạch.

### 4. Luật phân quyền

1. Bấm nút trên hình để chọn thuộc tính chủ thể, rồi nút để chọn thuộc tính đối tượng. Nút ở nhánh chủ thể tự vào phía chủ thể, nút ở nhánh đối tượng tự vào phía đối tượng. Nút lá (một người, một tệp cụ thể) vào ô "nút lá".
2. Chọn hành động (đọc, ghi, xóa).
3. Đọc câu luật tiếng Việt hiện ra ở giữa, rồi bấm "Tạo luật". Luật với cây gắn sẵn tên database.
4. Muốn thấy luật dưới dạng tuple của bài (mục 3.2.2), mở "Xem tuple và JSON của luật đang dựng" ngay dưới ô hành động. Bảng liệt kê bảy phần tử theo đúng thứ tự: database, thuộc tính chủ thể, nút lá chủ thể (tùy chọn), thuộc tính đối tượng, nút lá đối tượng (tùy chọn), hành động, quyền. Phần tử để trống nghĩa là áp dụng cho mọi nút. Dưới bảng là cùng luật đó dạng JSON, đúng khuôn của `rules` trong `samples/*.json` (nút trong luật ghi bằng id đầy đủ), có nút "Sao chép JSON". Mỗi luật trong danh sách bên dưới cũng có nút "Xem tuple và JSON" để mở cùng nội dung.

Danh sách luật hiện có nằm bên dưới. Bấm một luật để chỉ tô riêng luật đó trên hình. Viền xanh dương là nút chủ thể, viền cam là nút đối tượng, nền lục là nút của luật cho phép, nền nhạt hơn là nút con kế thừa. Nút "Khôi phục luật mẫu" đưa danh sách về như lúc mới nạp.

Với graph, các cạnh `can read`, `can write`, `can delete` tự được tính là luật, nên bạn thấy chúng trong danh sách với nhãn "cạnh". Chúng không xóa được vì nằm trong dữ liệu. Mẫu Graph còn có tầng vai trò (nút `VaiTro_...`, cạnh `has role`): bài nói RBAC làm được bằng cách coi một lớp nút là vai trò (mục 3.2.2, 3.2.3). Nút vai trò không tự vào phía nào, bạn chọn phía bằng tay.

### 5. Kiểm tra quyền

Chọn chủ thể, hành động, đối tượng. Bạn chọn bằng danh sách hoặc bấm thẳng nút trên hình. Bấm "Kiểm tra quyền".

Kết quả gồm:

- "Được phép" hay "Chưa được cấp quyền" với câu giải thích một dòng.
- Danh sách các bước: tập thuộc tính của hai bên, luật nào khớp, kết luận cuối.
- Đường đi tô trên hình: viền xanh dương là chuỗi thuộc tính của chủ thể, viền cam là của đối tượng, nút của luật khớp được tô nền.
- Đoạn mã `decide()` đang chạy, dòng quyết định được tô vàng.

Mục "Kịch bản gợi ý" bên dưới có sẵn các ca đáng xem. Bấm một ca là chạy luôn.

Cách hệ thống quyết định:

![Cách quyết định](img/quyet-dinh.svg)

Bài chỉ có luật cho phép, nên không có xung đột giữa luật cấm và luật cho phép. Khi không có luật nào khớp, demo báo "chưa được cấp quyền", không phải "bị cấm".

## Ba màn hình "Minh họa thêm"

**Dữ liệu theo người dùng.** Chọn một người dùng và một hành động. Bạn thấy cùng một CSDL nhưng phần không có quyền bị che bằng dấu chấm. Chọn Chi trong mẫu Document với hành động đọc: hai tệp Hà Nội hiện ra, báo cáo HCM và bảng lương bị che vì không có luật cho phép nào phủ.

**So sánh và truy vấn ngược.** Hai cây giống hệt nhau đặt cạnh nhau (hoặc chồng lên nhau trên màn hẹp). Cây trên là phân quyền mức database như phần lớn NoSQL làm hiện nay: ai có vai trò thì thấy hết, nên mọi nút đều lục đậm. Cây dưới là kết quả khi dùng luật tuple trên cùng dữ liệu. Chọn một chủ thể và một hành động: lá được cấp có màu lục, lá chưa được cấp màu xám. Nút giữa lấy màu từ các lá bên dưới: lục đậm là được hết, lục nhạt là được một phần, xám là không được lá nào. Bấm vào bất kỳ nút nào trên cây để hỏi "ai được truy cập nút này", câu mà bài nói là khó làm trên NoSQL gốc. Danh sách chia ba nhóm: được hết, một phần, chưa được cấp.

**An toàn và nhật ký.** Ô trên cùng quét chuỗi nguy hiểm như `$where` và hàm JavaScript, theo mục 4.2 của bài. Có bốn ví dụ bấm sẵn. Bảng dưới là nhật ký mọi lượt bạn đã kiểm tra ở bước 5, tải về được dạng JSON.

## Kịch bản demo khoảng 7 phút

Dùng mẫu Document, bấm theo thứ tự này. Mỗi bước ghi kết quả bạn sẽ thấy.

1. **Nạp dữ liệu.** Chọn Document. Nói: hệ thống nhận ra document vì collection chứa mảng đối tượng, và chỉ ra dòng mã quyết định.
2. **Cây.** Chuyển sang "Cây hoặc đồ thị". Chỉ vào các dải tầng: 5 tầng, tầng 2 là collection `CongTyA` (công ty), tầng 3 là các document phòng ban và bộ phận, tầng 4 là nhóm hoặc chi nhánh, tầng 5 là người dùng hoặc tệp. Phòng ban `phong_*` là phía chủ thể (chấm xanh), bộ phận `bophan_*` là phía đối tượng (chấm cam). Đây là cách ghép của hình 8 trong bài: collection là công ty, document là phòng ban.
3. **Giải thích.** Chuyển sang "Giải thích cách chia", bấm Bước tiếp khoảng năm lần. Chỉ ô JSON và dòng mã tô vàng cùng nhảy theo.
4. **Luật có sẵn.** Chuyển sang "Luật phân quyền", bấm luật R2. Hình chỉ còn tô riêng R2. Chỉ vào các nút con tô nhạt: quyền kế thừa.
5. **Tạo luật mới.** Bấm nút `nhom_tuyendung` ở nhánh chủ thể, rồi nút `chinhanh_HCM` ở nhánh đối tượng. Đọc câu luật rồi bấm "Tạo luật".
6. **Kiểm tra, ca được phép.** Chuyển sang "Kiểm tra quyền", bấm kịch bản "An đọc báo cáo Q3". Kết quả: được phép, luật R1 khớp.
7. **Kiểm tra, ca chưa được cấp.** Bấm kịch bản "Chi đọc báo cáo HCM". Kết quả: chưa được cấp, vì R2 chỉ phủ chi nhánh Hà Nội và không có luật nào khác phủ.
8. **Kế thừa.** Bấm kịch bản "Chi (kiểm toán) ghi tệp Hà Nội". Kết quả: được phép nhờ R2 gán ở chi nhánh, kế thừa xuống tận tệp.
9. **Góc nhìn người dùng.** Vào "Dữ liệu theo người dùng", chọn Chi và hành động đọc. Hai tệp Hà Nội hiện ra, các tệp còn lại bị che.
10. **So sánh.** Vào "So sánh và truy vấn ngược": hai cây cạnh nhau, cây trên xanh hết, cây dưới chỉ xanh ở phần có luật. Bấm một nút để hỏi "ai được truy cập nút này".
11. **Graph và vai trò.** Quay lại bước 1, chọn Graph. Vào "Kiểm tra quyền", bấm "An đọc báo cáo Q3": được phép nhờ cạnh `can read` từ NhomThue. Bấm "Bình ghi ngân sách 2027 nhờ vai trò trưởng phòng": được phép qua nút vai trò `VaiTro_TruongPhong` (luật G3).

Đổi mẫu sẽ nạp lại luật mẫu của mẫu đó và bỏ luật bạn vừa tạo.

## Kịch bản cho ba màn hình "Minh họa thêm"

Ba màn này nằm dưới nhóm "Minh họa thêm" ở cột trái. Dùng mẫu Document với luật mẫu (chưa thêm luật nào), mỗi màn khoảng 1 đến 2 phút. Nếu bạn đã chạy kịch bản 7 phút ở trên, số liệu có thể lệch một chút vì luật bạn tạo ở bước 5. Bấm "Khôi phục luật mẫu" ở màn "Luật phân quyền" để về trạng thái ban đầu.

### Dữ liệu theo người dùng (khoảng 1 phút)

Ý chính: cùng một CSDL, mỗi người thấy một phần khác nhau. Phần không có luật cho phép bị che. Đây là cách nhìn trực quan của việc phân quyền mịn mà mục 3.3 và 4.1 nói NoSQL thường thiếu.

1. Vào "Dữ liệu theo người dùng". Chọn người dùng **Chi**, hành động **Đọc**.
2. Chỉ vào dòng đầu: Chi đọc được **2 / 4** đối tượng. Hai tệp của chi nhánh Hà Nội (báo cáo Q3, ngân sách 2027) hiện tên, báo cáo HCM và bảng lương hiện dấu chấm kèm chữ "bị che". Nói: luật R2 gán ở chi nhánh Hà Nội, quyền kế thừa xuống từng tệp.
3. Đổi sang **Dũng**. Chỉ còn **1 / 4**: bảng lương (luật R3).
4. Đổi hành động sang **Ghi** với Chi. Vẫn thấy hai tệp Hà Nội, vì R2 cho cả đọc và ghi. Đổi sang **Xóa**: tất cả bị che.

Nếu hỏi "bị che hay bị cấm?": ở đây "che" nghĩa là chưa có luật cho phép nào phủ, bài không có luật cấm.

### So sánh và truy vấn ngược (khoảng 2 phút)

Ý chính: phân quyền mức database thường cấp thừa, luật tuple thì chính xác hơn. Và với luật dạng nút, câu hỏi "ai được truy cập tệp này" trả lời được ngay. Bài nói câu này khó trên NoSQL (mục 3.2).

1. Vào "So sánh và truy vấn ngược". Hành động **Đọc**.
2. Chọn chủ thể **An**. Đọc dòng tổng kết: mức database cho An **4 / 4** đối tượng, luật tuple chỉ cho **1**, cấp thừa **3**. Chỉ vào hai cây: cây trên xanh hết, cây dưới chỉ `baocao_Q3.pdf` xanh kèm nhãn R1, còn lại xám. Nói: mô hình "ai có vai trò thì thấy hết" là thực trạng bài nêu ở mục 3.3 và 4.1.
3. Bấm vào `baocao_Q3.pdf` trên cây: được đọc là An, Bình, Chi, chưa được cấp là Dũng. Bấm `luong_T10.xlsx`: chỉ Dũng được đọc. Bấm nút giữa `chinhanh_HN` (của `bophan_TaiChinh`): Chi được hết, An và Bình được một phần (chỉ báo cáo Q3), Dũng chưa được cấp. Nói: nút giữa không có luật riêng, màu của nó là tổng hợp từ các lá.
4. Nói cách làm: hệ thống không tra một bảng quyền có sẵn. Với mỗi lá dưới nút được hỏi, nó thử từng chủ thể qua cùng hàm kiểm tra quyền rồi gộp kết quả.
5. Tùy chọn: sang "Luật phân quyền", tạo luật cho `nhom_tuyendung` đọc `chinhanh_HCM`, quay lại màn này. Chọn Dũng: số đối tượng tuple cho phép tăng, và khi bấm `baocao_HCM_Q3.pdf` có thêm Dũng.

### An toàn và nhật ký (khoảng 2 phút)

Ý chính: hai việc bài nhắc tới ở mục 4.2 (injection qua `$where`) và 4.6 (ghi nhật ký truy cập). Bộ chặn là danh sách mẫu để minh họa, không phải bộ lọc hoàn chỉnh.

1. Vào "An toàn và nhật ký". Ô trên cùng đã có sẵn `{"$where": "sleep(5000)"}`. Kết quả: bị chặn, kèm hai lý do ($where, và lời gọi `sleep`).
2. Bấm lần lượt hai nút còn lại: "Hàm JavaScript" bị chặn vì có định nghĩa hàm, "Chèn câu lệnh" bị chặn vì có câu lệnh sau dấu chấm phẩy.
3. Xóa ô và gõ `{"phong": "KeToan"}`. Kết quả: an toàn, được chấp nhận.
4. Nói: `$where` nhận cả hàm JavaScript, nên kẻ tấn công có thể chèn mã vào truy vấn (mục 4.2).
5. Kéo xuống "Nhật ký". Nếu còn trống, sang "Kiểm tra quyền" bấm 2 đến 3 kịch bản rồi quay lại. Mỗi lượt có giờ, chủ thể, hành động, đối tượng, kết quả (Được phép hoặc Chưa được cấp) và luật đã khớp. Cạnh của graph hiện là "cạnh".
6. Bấm "Tải JSON" để tải nhật ký. "Xóa nhật ký" làm sạch bảng.

Nhật ký chỉ nằm trong bộ nhớ của trang. Tải lại trang là mất, nên nếu cần giữ thì tải JSON trước.

## Câu hỏi hay gặp

**Vì sao chủ thể nằm trong CSDL?** Đó là giả định của bài báo: người dùng, tệp và thuộc tính đều lưu trong chính NoSQL, nên luật tham chiếu thẳng tới nút trong cây.

**Demo lưu dữ liệu ở đâu?** Không lưu đâu cả. Luật bạn tạo, nhật ký và lựa chọn nằm trong bộ nhớ của trang, không dùng localStorage hay máy chủ. Tải lại trang (F5) là về trạng thái ban đầu. Muốn về luật mẫu mà không tải lại: nút "Khôi phục luật mẫu" ở màn Luật phân quyền, và "Xóa nhật ký" ở màn An toàn và nhật ký.

**Demo có nối MongoDB hay Neo4j thật không?** Không. Lớp phân quyền chạy trên mô hình cây và đồ thị trong bộ nhớ, dựng từ JSON mẫu. Chưa có phần viết lại truy vấn, và chưa đo hiệu năng.

**Demo có luật có điều kiện không?** Không. Bài chỉ nêu ví dụ điều kiện ở mục 3.3 ("không truy cập dữ liệu có class lớn hơn 10") và nhắc điều kiện môi trường ở mục 4.7 như khó khăn và hướng cần cân nhắc, không đưa cú pháp, nên demo không tự đặt ra một cú pháp.

**Bộ chặn `$where` đã đủ chưa?** Chưa. Nó dùng danh sách mẫu chuỗi nguy hiểm để minh họa ý của mục 4.2, chưa phải bộ lọc hoàn chỉnh.

**Luật cấm đâu?** Bài chỉ mô tả luật cho phép ("permitted action", mục 3.2.3). Demo theo đúng như vậy: ai không có luật cho phép nào phủ thì chưa được cấp quyền.

**Phụ lục A (liên hiệp tài nguyên) và các mục 4.3 đến 4.5, 4.9?** Mẫu Federation vẽ lại quan hệ của Phụ lục A thành đồ thị, chỉ để xem. Các mục 4.3 (ngôn ngữ truy vấn), 4.4 (nhất quán dữ liệu), 4.5 (hiệu năng), 4.9 (kết hợp RDBMS) là nhận xét chung về NoSQL, cần hệ thống phân tán thật nên demo không mô phỏng.

## Thêm dữ liệu mẫu mới

Mỗi mẫu là một tệp JSON trong thư mục `samples/`. Cách thêm:

1. Sao chép một tệp có sẵn cùng loại, đổi `id` và `title`.
2. Sửa `data` thành dữ liệu của bạn. Hình dạng dữ liệu quyết định loại được nhận ra:
   - có `nodes` và `edges`: graph;
   - collection chứa mảng đối tượng (nhãn lấy từ `_id`): document;
   - giá trị nằm ngay dưới khóa của bảng: key-value;
   - giá trị nằm sau hai tầng khóa lồng nhau: wide-column.
3. Với cây, điền `subjectRoots` và `objectRoots` là id của các nút chứa chủ thể và đối tượng. Id của một nút là đường dẫn tới nó nối bằng dấu `/`, ví dụ `CSDL_NoiBo/CongTyA/phong_KeToan`.
4. Viết `rules` (với cây, mỗi luật có `database` là id nút gốc) và `scenarios` (mỗi kịch bản có `expect` là `allow` hoặc `not-granted`).
5. Thêm tệp vào danh sách trong `src/core/samples.ts`.
6. Chạy `npm test`. Bài kiểm tra tự chạy mọi kịch bản của mọi mẫu và báo lỗi nếu có luật trỏ tới nút không tồn tại hoặc kết quả khác `expect`.

## Nếu cần tìm trong mã nguồn

| Việc | Tệp |
|---|---|
| Nhận diện loại NoSQL | `src/core/detect.ts` |
| Dựng cây và đồ thị | `src/core/build.ts` |
| Đánh giá luật, giải thích quyết định | `src/core/rules.ts` |
| Quét chuỗi nguy hiểm | `src/core/guard.ts` |
| Truy vấn ngược, so sánh với mức database | `src/core/view.ts` |
| Hình cây, hình đồ thị | `src/ui/TreeView.tsx`, `src/ui/GraphView.tsx` |

Các chú thích dạng `@step:...`, `@rule:...`, `@detect:...` trong mã là mốc để khung mã trên giao diện tô sáng đúng dòng đang chạy. Đừng xóa chúng.
