import { apiClient } from './api-client';

export interface DashboardStats {
  todayRevenue: number;
  yesterdayRevenue: number;
  monthlyRevenue: number;
  previousMonthRevenue: number;
  monthlyGoal: number;
  avgSaleAmount: number;
  monthOverMonth: number;
  totalClients: number;
  activeClients: number;
  totalProducts: number;
  lowStockProducts: number;
  totalSales: number;
  pendingInvoices: number;
  overdueInvoices: number;
  recentSales: Array<{
    id: number;
    client: string;
    amount: number;
    date: string;
  }>;
  salesByMonth: Array<{
    month: string;
    revenue: number;
    sales: number;
  }>;
  topProducts: Array<{
    name: string;
    quantity: number;
    revenue: number;
  }>;
  clientDistribution: Array<{
    name: string;
    value: number;
  }>;
}

export const dashboardService = {
  async getStats(dateRange?: string): Promise<DashboardStats> {
    const params = dateRange ? `?range=${dateRange}` : '';
    return apiClient.get<DashboardStats>(`/dashboard/stats${params}`);
  },
};

