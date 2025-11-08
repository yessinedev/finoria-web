import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { DashboardService } from '../services/dashboard.service';
import { AuthRequest } from '../types/auth';

export const dashboardRoutes = Router();

dashboardRoutes.use(authenticateToken);

dashboardRoutes.get('/stats', async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const dateRange = (req.query.range as string) || '30';
    const stats = await DashboardService.getStats(dateRange, authReq.organizationId!);
    res.json(stats);
  } catch (error: any) {
    console.error('Error getting dashboard stats:', error);
    // Return default values in case of error
    res.json({
      todayRevenue: 0,
      yesterdayRevenue: 0,
      monthlyRevenue: 0,
      previousMonthRevenue: 0,
      monthlyGoal: 0,
      avgSaleAmount: 0,
      monthOverMonth: 0,
      totalClients: 0,
      activeClients: 0,
      totalProducts: 0,
      lowStockProducts: 0,
      totalSales: 0,
      pendingInvoices: 0,
      overdueInvoices: 0,
      recentSales: [],
      salesByMonth: [],
      topProducts: [],
      clientDistribution: [],
    });
  }
});

