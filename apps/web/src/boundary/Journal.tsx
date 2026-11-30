import { Link, useParams } from "react-router-dom";
import { PageHead } from "../components";

const guides = [
  {
    slug: "chon-kich-thuoc-dong-ho",
    title: "Chọn kích thước đồng hồ theo cổ tay",
    illustration: "vnwatch-hero.webp",
    lead: "Đường kính mặt chỉ là một phần. Hãy xem cả khoảng cách từ vấu đến vấu và độ dày vỏ.",
    sections: [
      [
        "Đo cổ tay",
        "Dùng thước dây mềm quấn tại vị trí bạn thường đeo đồng hồ. Đo vừa sát tay, rồi xem thông số kích thước trong trang chi tiết sản phẩm.",
      ],
      [
        "Nhìn chiều dài vấu",
        "Nếu vấu dây nhô ra khỏi hai cạnh cổ tay, đồng hồ có thể trông lớn hơn kích thước ghi trên thông số. Vỏ vuông cũng thường tạo cảm giác rộng hơn vỏ tròn có cùng số đo.",
      ],
      [
        "So sánh khi phân vân",
        "Chọn vài mẫu vào bảng so sánh, đối chiếu đường kính, dây đeo và bộ máy trước khi quyết định.",
      ],
    ],
    link: "/tim-kiem",
    action: "Xem đồng hồ đeo tay",
  },
  {
    slug: "phan-biet-cac-loai-may",
    title: "Máy quartz, automatic và solar khác nhau thế nào?",
    illustration: "vnwatch-hero-japan.webp",
    lead: "Ba cơ chế lấy năng lượng khác nhau dẫn tới cách sử dụng và chăm sóc khác nhau.",
    sections: [
      [
        "Quartz",
        "Bộ dao động thạch anh dùng năng lượng từ pin. Đây là lựa chọn phù hợp nếu bạn muốn đeo luân phiên nhiều chiếc và ưu tiên sự tiện dụng.",
      ],
      [
        "Automatic",
        "Chuyển động cổ tay giúp bộ máy cơ lên cót. Nếu để lâu hơn mức trữ cót, đồng hồ có thể dừng và bạn cần chỉnh lại giờ.",
      ],
      [
        "Solar",
        "Bộ máy dùng ánh sáng để nạp năng lượng. Cách nạp và thời gian dự trữ tùy mẫu, nên hãy đọc hướng dẫn của nhà sản xuất.",
      ],
    ],
    link: "/tim-kiem?kieuMay=Automatic",
    action: "Xem mẫu automatic",
  },
  {
    slug: "bao-quan-dong-ho",
    title: "Giữ đồng hồ bền đẹp khi đeo hằng ngày",
    illustration: "vnwatch-hero-swiss.webp",
    lead: "Vệ sinh đúng cách và để ý mức chống nước giúp đồng hồ sử dụng được lâu hơn.",
    sections: [
      [
        "Vệ sinh theo chất liệu",
        "Sau khi đeo, lau bằng khăn mềm. Tránh ngâm dây da và kiểm tra hướng dẫn của hãng trước khi dùng hóa chất vệ sinh.",
      ],
      [
        "Kiểm tra mức chống nước",
        "Thông số chống nước phụ thuộc vào từng mẫu và điều kiện thử nghiệm. Hãy xem khuyến cáo của nhà sản xuất trước khi bơi hoặc tiếp xúc với nước nóng.",
      ],
      [
        "Lưu thông tin bảo hành",
        "Giữ hóa đơn và phiếu bảo hành của bạn để thuận tiện khi cần tra cứu hoặc liên hệ hỗ trợ.",
      ],
    ],
    link: "/tra-cuu-bao-hanh",
    action: "Tra cứu bảo hành",
  },
];

export function Journal() {
  const { slug } = useParams();
  const article = guides.find((item) => item.slug === slug);
  if (slug && !article) {
    return (
      <section className="wrap page stack">
        <PageHead title="Không tìm thấy bài viết" />
        <Link className="outline" to="/tin-tuc">
          Về trang Tin tức
        </Link>
      </section>
    );
  }
  if (article) {
    return (
      <article className="wrap page journal-article stack">
        <Link to="/tin-tuc" className="breadcrumb">
          Tin tức và cẩm nang
        </Link>
        <h1>{article.title}</h1>
        <p className="muted">{article.lead}</p>
        <img
          className="article-hero"
          src={`/images/${article.illustration}`}
          alt=""
        />
        {article.sections.map(([title, paragraph]) => (
          <section className="stack" key={title}>
            <h2>{title}</h2>
            <p>{paragraph}</p>
          </section>
        ))}
        <Link className="primary" to={article.link}>
          {article.action}
        </Link>
      </article>
    );
  }
  return (
    <section className="wrap page">
      <PageHead
        title="Tin tức và cẩm nang"
        description="Kinh nghiệm chọn, sử dụng và chăm sóc đồng hồ từ VNWatch."
      />
      <div className="journal-grid">
        {guides.map((item) => (
          <article key={item.slug} className="journal-card">
            <Link to={`/tin-tuc/${item.slug}`}>
              <img src={`/images/${item.illustration}`} alt="" loading="lazy" />
              <h2>{item.title}</h2>
            </Link>
            <p>{item.lead}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
