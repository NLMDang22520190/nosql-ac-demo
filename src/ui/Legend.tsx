/** Chú giải cho hình: nói rõ các chấm, viền và màu nền nghĩa là gì. */
export function Legend({ kind, overlay }: { kind: 'tree' | 'graph' | 'compare'; overlay: boolean }) {
  return (
    <div className="legend-bar" aria-label="Chú giải">
      {kind === 'compare' ? (
        <>
          <span className="lg"><i className="fill ok" />Lục đậm: được hết các tệp bên dưới</span>
          <span className="lg"><i className="fill ok soft" />Lục nhạt: được một phần</span>
          <span className="lg"><i className="fill none" />Xám: chưa được cấp</span>
          <span className="lg"><i className="ring subject" />Viền xanh dương: chủ thể (nét đứt: chủ thể chỉ được một phần của nút đang hỏi)</span>
          <span className="lg"><i className="ring object" />Viền cam: nút đang hỏi</span>
        </>
      ) : kind === 'tree' ? (
        <>
          <span className="lg"><i className="dot subject" />Chấm tròn xanh dương: nút thuộc vùng <b>chủ thể</b> (người dùng)</span>
          <span className="lg"><i className="dot object" />Ô vuông cam: nút thuộc vùng <b>đối tượng</b> (tệp, dữ liệu)</span>
          <span className="lg"><i className="bar" />Thanh màu trên đầu nút: màu của tầng (đậm là tầng nông, nhạt là tầng sâu)</span>
        </>
      ) : (
        <>
          <span className="lg"><i className="shape user" />Người dùng</span>
          <span className="lg"><i className="shape group" />Nhóm</span>
          <span className="lg"><i className="shape org" />Đơn vị</span>
          <span className="lg"><i className="shape file" />Tệp</span>
          <span className="lg"><i className="shape role" />Vai trò</span>
          <span className="lg"><i className="shape rp" />Nhà cung cấp tài nguyên</span>
          <span className="lg"><i className="shape rm" />Bộ quản lý tài nguyên</span>
          <span className="lg"><i className="shape rc" />Bên tiêu thụ</span>
          <span className="lg"><i className="edge" />Cạnh thường: tạo nên thuộc tính của nút</span>
          <span className="lg"><i className="edge ok" />Nét đứt: luật cho phép. Cạnh <code>can read</code> (hoặc write, delete) nằm sẵn trong dữ liệu, nhãn <code>G1: đọc</code> là luật vẽ từ nút chủ thể tới nút đối tượng</span>
        </>
      )}
      {overlay && kind !== 'compare' && (
        <>
          <span className="lg"><i className="ring subject" />Viền xanh dương: nút chủ thể của luật hoặc của đường đi</span>
          <span className="lg"><i className="ring object" />Viền cam: nút đối tượng</span>
          <span className="lg"><i className="fill ok" />Nền lục: luật cho phép</span>
          {kind === 'tree' && <span className="lg"><i className="fill ok soft" />Nền nhạt: nút con kế thừa quyền</span>}
          <span className="lg"><i className="ring sel" />Viền đen hoặc vàng: nút đang chọn</span>
        </>
      )}
    </div>
  )
}
