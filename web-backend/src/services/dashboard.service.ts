import { pool } from '../config/database';

export class DashboardService {
  static async getStats(dateRange: string, organizationId: number) {
    const range = dateRange || '30';

    let startDate: Date;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (range) {
      case '7':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '365':
        startDate = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
        break;
      default:
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30);
    }

    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = today.toISOString().split('T')[0];

    // Today's revenue
    const todayRevenue = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue 
       FROM sales 
       WHERE DATE(sale_date) = CURRENT_DATE 
       AND organization_id = $1`,
      [organizationId]
    );

    // Yesterday's revenue
    const yesterdayRevenue = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue 
       FROM sales 
       WHERE DATE(sale_date) = CURRENT_DATE - INTERVAL '1 day'
       AND organization_id = $1`,
      [organizationId]
    );

    // Monthly revenue (current month)
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .split('T')[0];
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0];

    const monthlyRevenue = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue 
       FROM sales 
       WHERE DATE(sale_date) BETWEEN $1 AND $2 
       AND organization_id = $3`,
      [firstDayOfMonth, lastDayOfMonth, organizationId]
    );

    // Previous month revenue
    const previousMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      .toISOString()
      .split('T')[0];
    const previousMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0)
      .toISOString()
      .split('T')[0];

    const previousMonthRevenue = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue 
       FROM sales 
       WHERE DATE(sale_date) BETWEEN $1 AND $2 
       AND organization_id = $3`,
      [previousMonthStart, previousMonthEnd, organizationId]
    );

    // Calculate monthly goal (average of last 3 months revenue)
    const threeMonthsAgoStart = new Date(today.getFullYear(), today.getMonth() - 3, 1)
      .toISOString()
      .split('T')[0];
    const threeMonthsAgoEnd = new Date(today.getFullYear(), today.getMonth(), 0)
      .toISOString()
      .split('T')[0];

    const avgMonthlyRevenue = await pool.query(
      `SELECT COALESCE(AVG(monthly_revenue), 0) as avg_revenue
       FROM (
         SELECT 
           TO_CHAR(sale_date, 'YYYY-MM') as month,
           SUM(total_amount) as monthly_revenue
         FROM sales 
         WHERE DATE(sale_date) BETWEEN $1 AND $2 
         AND organization_id = $3
         GROUP BY TO_CHAR(sale_date, 'YYYY-MM')
       ) monthly_data`,
      [threeMonthsAgoStart, threeMonthsAgoEnd, organizationId]
    );

    // Total clients
    const totalClients = await pool.query(
      'SELECT COUNT(*) as count FROM clients WHERE organization_id = $1',
      [organizationId]
    );

    // Active clients in selected period
    const activeClients = await pool.query(
      `SELECT COUNT(DISTINCT s.client_id) as count
       FROM sales s
       WHERE DATE(s.sale_date) BETWEEN $1 AND $2
       AND s.organization_id = $3`,
      [startDateStr, endDateStr, organizationId]
    );

    // Total products
    const totalProducts = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE is_active = true AND organization_id = $1',
      [organizationId]
    );

    // Low stock products
    const lowStockProducts = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE is_active = true AND stock <= 5 AND organization_id = $1',
      [organizationId]
    );

    // Total sales (within date range)
    const totalSales = await pool.query(
      `SELECT COUNT(*) as count FROM sales 
       WHERE DATE(sale_date) BETWEEN $1 AND $2 
       AND organization_id = $3`,
      [startDateStr, endDateStr, organizationId]
    );

    // Pending invoices
    const pendingInvoices = await pool.query(
      `SELECT COUNT(*) as count FROM invoices 
       WHERE status = 'En attente' 
       AND organization_id = $1`,
      [organizationId]
    );

    // Overdue invoices
    const overdueInvoices = await pool.query(
      `SELECT COUNT(*) as count 
       FROM invoices 
       WHERE status = 'En attente' 
       AND DATE(issue_date) < CURRENT_DATE - INTERVAL '30 days'
       AND organization_id = $1`,
      [organizationId]
    );

    // Recent sales (last 5, within date range)
    const recentSales = await pool.query(
      `SELECT s.id, c.name as client, s.total_amount as amount, s.sale_date as date
       FROM sales s
       JOIN clients c ON s.client_id = c.id
       WHERE DATE(s.sale_date) BETWEEN $1 AND $2
       AND s.organization_id = $3
       ORDER BY s.sale_date DESC
       LIMIT 5`,
      [startDateStr, endDateStr, organizationId]
    );

    // Sales by month/day for the selected date range
    let salesByMonthQuery: string;
    if (range === '7') {
      salesByMonthQuery = `
        SELECT 
          TO_CHAR(sale_date, 'DD/MM') as month,
          SUM(total_amount) as revenue,
          COUNT(*)::integer as sales
        FROM sales 
        WHERE DATE(sale_date) BETWEEN $1 AND $2
        AND organization_id = $3
        GROUP BY DATE(sale_date)
        ORDER BY DATE(sale_date)
      `;
    } else {
      salesByMonthQuery = `
        SELECT 
          TO_CHAR(sale_date, 'MM/YYYY') as month,
          SUM(total_amount) as revenue,
          COUNT(*)::integer as sales
        FROM sales 
        WHERE DATE(sale_date) BETWEEN $1 AND $2
        AND organization_id = $3
        GROUP BY TO_CHAR(sale_date, 'YYYY-MM')
        ORDER BY TO_CHAR(sale_date, 'YYYY-MM')
      `;
    }

    const salesByMonth = await pool.query(salesByMonthQuery, [
      startDateStr,
      endDateStr,
      organizationId,
    ]);

    // Average sale amount
    const avgSaleAmount = await pool.query(
      `SELECT COALESCE(AVG(total_amount), 0) as avg
       FROM sales
       WHERE DATE(sale_date) BETWEEN $1 AND $2
       AND organization_id = $3`,
      [startDateStr, endDateStr, organizationId]
    );

    // Month over month growth
    const monthOverMonth =
      parseFloat(previousMonthRevenue.rows[0]?.revenue || '0') > 0
        ? ((parseFloat(monthlyRevenue.rows[0]?.revenue || '0') -
            parseFloat(previousMonthRevenue.rows[0]?.revenue || '0')) /
            parseFloat(previousMonthRevenue.rows[0]?.revenue || '1')) *
          100
        : 0;

    // Top products by revenue
    const topProducts = await pool.query(
      `SELECT 
         p.name,
         SUM(si.quantity)::integer as quantity,
         SUM(si.total_price) as revenue
       FROM sale_items si
       JOIN products p ON si.product_id = p.id
       JOIN sales s ON si.sale_id = s.id
       WHERE DATE(s.sale_date) BETWEEN $1 AND $2
       AND s.organization_id = $3
       GROUP BY si.product_id, p.name
       ORDER BY revenue DESC
       LIMIT 5`,
      [startDateStr, endDateStr, organizationId]
    );

    // Client distribution by company vs individual
    const clientDistribution = await pool.query(
      `SELECT 
         CASE 
           WHEN company IS NOT NULL AND company != '' THEN 'Entreprises' 
           ELSE 'Particuliers' 
         END as client_type,
         COUNT(*)::integer as count
       FROM clients
       WHERE organization_id = $1
       GROUP BY client_type`,
      [organizationId]
    );

    // Format client distribution
    const clientDistributionFormatted = clientDistribution.rows.map((item: any) => ({
      name: item.client_type || 'Inconnu',
      value: item.count || 0,
    }));

    // Ensure we have all client types
    const clientTypes = ['Entreprises', 'Particuliers', 'Associations'];
    clientTypes.forEach((type) => {
      if (!clientDistributionFormatted.find((item: any) => item.name === type)) {
        clientDistributionFormatted.push({ name: type, value: 0 });
      }
    });

    return {
      todayRevenue: parseFloat(todayRevenue.rows[0]?.revenue || '0'),
      yesterdayRevenue: parseFloat(yesterdayRevenue.rows[0]?.revenue || '0'),
      monthlyRevenue: parseFloat(monthlyRevenue.rows[0]?.revenue || '0'),
      previousMonthRevenue: parseFloat(previousMonthRevenue.rows[0]?.revenue || '0'),
      monthlyGoal: parseFloat(avgMonthlyRevenue.rows[0]?.avg_revenue || '0'),
      avgSaleAmount: parseFloat(avgSaleAmount.rows[0]?.avg || '0'),
      monthOverMonth: monthOverMonth,
      totalClients: parseInt(totalClients.rows[0]?.count || '0'),
      activeClients: parseInt(activeClients.rows[0]?.count || '0'),
      totalProducts: parseInt(totalProducts.rows[0]?.count || '0'),
      lowStockProducts: parseInt(lowStockProducts.rows[0]?.count || '0'),
      totalSales: parseInt(totalSales.rows[0]?.count || '0'),
      pendingInvoices: parseInt(pendingInvoices.rows[0]?.count || '0'),
      overdueInvoices: parseInt(overdueInvoices.rows[0]?.count || '0'),
      recentSales: recentSales.rows || [],
      salesByMonth: salesByMonth.rows || [],
      topProducts: topProducts.rows || [],
      clientDistribution: clientDistributionFormatted || [],
    };
  }
}

