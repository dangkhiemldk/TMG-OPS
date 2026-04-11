-- Thay đổi cấu trúc bảng branches hiện tại
-- Thêm cột "code" (Mã Chi Nhánh)
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS code TEXT UNIQUE;

-- Chuyển cột manager_email thành không bắt buộc (vì cột này không có ở trong ảnh)
ALTER TABLE public.branches ALTER COLUMN manager_email DROP NOT NULL;

-- Xóa dữ liệu cũ (nếu có để Insert mới không bị trùng)
TRUNCATE TABLE public.branches CASCADE;

-- Insert dữ liệu chuẩn bao gồm Mã Chi Nhánh và Tên Chi Nhánh
INSERT INTO public.branches (code, name) 
VALUES 
    ('DONG_NGUYEN_PMH', 'ĐÔNG NGUYÊN PHÚ MỸ HƯNG'),
    ('DONG_NGUYEN_CL', 'ĐÔNG NGUYÊN CHỢ LỚN'),
    ('DONG_HY_CVL', 'ĐÔNG HỶ CHÂU VĂN LIÊM'),
    ('DONDON_THISO', 'DONDON THISO'),
    ('KHO', 'KHO TỔNG'),
    ('BA_MY', 'BÚN BÒ BÀ MỸ');
