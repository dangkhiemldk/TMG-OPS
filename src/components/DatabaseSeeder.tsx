import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Database, Loader2, CheckCircle2 } from 'lucide-react';

export default function DatabaseSeeder() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');

  const runSeeder = async () => {
    setLoading(true);
    setStatus('Đang tạo tài khoản Admin mặc định...');
    
    try {
      // 1. Create or Login Admin User
      let user;
      const email = 'admin@tmg-ops.com';
      const password = 'Password!123';
      
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError && signUpError.message.includes('already registered')) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (loginError) throw loginError;
        user = loginData.user;
      } else if (signUpError) {
        throw signUpError;
      } else {
        user = signUpData.user;
      }

      if (!user) throw new Error("Could not create or login user.");

      setStatus('Đang khởi tạo profile Staff...');
      // 2. Set account as Admin in staff table
      const { error: staffErr } = await supabase.from('staff').upsert({
        id: user.id,
        employee_id: 'ADMIN',
        name: 'System Admin',
        branch_id: 'b1',
        role: 'Manager',
        permissions: ['revenue', 'inventory', 'operations']
      });
      if (staffErr) throw staffErr;

      setStatus('Đang tạo dữ liệu Kho (Inventory)...');
      // 3. Clear/Add Inventory
      const inventoryItems = [
        { branch_id: 'b1', sku: 'BEEF01', name: 'Thịt Bò Mỹ', category: 'Thịt', unit: 'kg', cost_price: 200000, stock: 15, min_stock: 5, max_stock: 25, shelf_life_days: 5 },
        { branch_id: 'b1', sku: 'MILK01', name: 'Sữa Tươi', category: 'Đồ uống', unit: 'lít', cost_price: 35000, stock: 4, min_stock: 10, max_stock: 50, shelf_life_days: 3 },
        { branch_id: 'b1', sku: 'VEG01', name: 'Cà Chua', category: 'Rau củ', unit: 'kg', cost_price: 25000, stock: 1, min_stock: 3, max_stock: 10, shelf_life_days: 4 },
        { branch_id: 'b1', sku: 'SPICE01', name: 'Muối', category: 'Gia vị', unit: 'kg', cost_price: 15000, stock: 50, min_stock: 20, max_stock: 100, shelf_life_days: 365 },
      ];
      await supabase.from('inventory_products').insert(inventoryItems);

      setStatus('Đang tạo dữ liệu Báo cáo (Cash Reports)...');
      // 4. Add some cash reports for current month & last month
      const currentMonthStr = new Date().toISOString().slice(0, 7);
      const lastMonthDate = new Date();
      lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
      const lastMonthStr = lastMonthDate.toISOString().slice(0, 7);

      const mockReports = [
        // Current Month
        {
          branch_id: 'b1',
          date: `${currentMonthStr}-02`,
          shift: 'Ca 2',
          cashier_name: 'System Admin',
          manual_total: 15500000,
          pax: 150,
          bill_count: 45,
          waste_cost: 450000,
          feedback_count: 15,
          google_stars5: 12,
          man_hours: 45,
          payments: { cash: 5000000, card: 8000000, grab: 2500000 },
          group_sales: { 'Main Dishes': 10000000, 'Beverages': 5500000 },
          product_sales: { 'Main Dishes__Phở Bò': 150, 'Beverages__Cà Phê': 200 },
          checklist_completed: true
        },
        {
          branch_id: 'b1',
          date: `${currentMonthStr}-15`,
          shift: 'Ca 2',
          cashier_name: 'System Admin',
          manual_total: 18200000,
          pax: 180,
          bill_count: 60,
          waste_cost: 150000,
          feedback_count: 20,
          google_stars5: 19,
          man_hours: 48,
          payments: { cash: 6000000, card: 10000000, grab: 2200000 },
          group_sales: { 'Main Dishes': 12000000, 'Beverages': 6200000 },
          product_sales: { 'Main Dishes__Phở Bò': 180, 'Beverages__Cà Phê': 250 },
          checklist_completed: true
        },
        // Last month
        {
          branch_id: 'b1',
          date: `${lastMonthStr}-15`,
          shift: 'Ca 2',
          cashier_name: 'System Admin',
          manual_total: 12500000,
          pax: 120,
          bill_count: 40,
          waste_cost: 200000,
          feedback_count: 10,
          google_stars5: 8,
          man_hours: 40,
          payments: {},
          group_sales: {},
          product_sales: {},
          checklist_completed: true
        }
      ];

      await supabase.from('cash_reports').insert(mockReports);

      setStatus('Thiết lập hoàn tất! Đang khởi động lại...');
      setTimeout(() => {
        window.location.reload();
      }, 3000);

    } catch (err: any) {
      console.error(err);
      setStatus(`Lỗi: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-[2rem] text-center space-y-4">
      <h3 className="font-bold text-blue-900 flex items-center justify-center gap-2">
        <Database size={18} />
        Thiết lập & Khởi tạo Database (Supabase)
      </h3>
      <p className="text-xs text-blue-800 opacity-80 leading-relaxed max-w-sm mx-auto">
        Bấm nút dưới đây để tạo tài khoản Admin và sinh dữ liệu mẫu (Sản phẩm, Báo cáo) trên Supabase Database.
      </p>
      
      <button 
        onClick={runSeeder}
        disabled={loading || status.includes('hoàn tất')}
        className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading && <Loader2 size={16} className="animate-spin" />}
        {!loading && status.includes('hoàn tất') && <CheckCircle2 size={16} />}
        {status ? status : 'Khởi tạo Dữ liệu Mẫu'}
      </button>
      <div className="text-[10px] text-blue-600 font-bold bg-white/50 p-2 rounded-xl mt-4">
        <p>Email: admin@tmg-ops.com</p>
        <p>Password: Password!123</p>
        <p>Employee ID: ADMIN</p>
      </div>
    </div>
  );
}
