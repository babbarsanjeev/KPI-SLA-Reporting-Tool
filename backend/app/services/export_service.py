"""
Export Service - PDF and Excel Report Generation
Digital COE Gen AI Team - Amdocs
"""

import io
from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from .kpi_service import KPIService
from ..schemas.kpi import ExportRequest, KPIDefinitionResponse, KPICurrentValueResponse


class ExportService:
    """Service for generating export reports."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.kpi_service = KPIService(db)
    
    async def export_dashboard(self, request: ExportRequest) -> bytes:
        """Export dashboard data in the requested format."""
        # Get data
        kpis = await self._get_export_data(request)
        
        if request.format == "excel":
            return await self._generate_excel(kpis, request)
        elif request.format == "csv":
            return await self._generate_csv(kpis, request)
        elif request.format == "pdf":
            return await self._generate_pdf(kpis, request)
        else:
            raise ValueError(f"Unsupported export format: {request.format}")
    
    async def _get_export_data(
        self,
        request: ExportRequest
    ) -> List[Dict[str, Any]]:
        """Get KPI data for export."""
        definitions = await self.kpi_service.get_all_definitions(
            category=request.category.value if request.category else None
        )
        
        # Filter by IDs if specified
        if request.kpi_ids:
            definitions = [d for d in definitions if d.id in request.kpi_ids]
        
        current_values = await self.kpi_service.get_current_values_bulk([d.id for d in definitions], trend_points=7)

        export_data = []
        for kpi_def in definitions:
            current = current_values.get(kpi_def.id)
            
            data = {
                "id": kpi_def.id,
                "name": kpi_def.name,
                "short_name": kpi_def.short_name,
                "category": kpi_def.category.value,
                "unit": kpi_def.unit,
                "sla_target": kpi_def.sla_target,
                "current_value": current.current_value if current else None,
                "status": current.status.value if current else "na",
                "trend": current.trend.value if current else "stable",
                "trend_percentage": current.trend_percentage if current else 0,
                "last_updated": current.last_updated.isoformat() if current else None,
            }
            
            if request.include_trends and current:
                data["data_points"] = [
                    {"date": dp.date, "value": dp.value, "target": dp.target}
                    for dp in current.data_points
                ]
            
            export_data.append(data)
        
        return export_data
    
    async def _generate_excel(
        self,
        data: List[Dict[str, Any]],
        request: ExportRequest
    ) -> bytes:
        """Generate Excel report."""
        try:
            import pandas as pd
            from io import BytesIO
            
            # Create DataFrame
            df = pd.DataFrame(data)
            
            # Create Excel writer
            output = BytesIO()
            with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
                # Main KPI sheet
                df_main = df[[
                    'id', 'name', 'category', 'unit', 'sla_target',
                    'current_value', 'status', 'trend', 'trend_percentage'
                ]]
                df_main.to_excel(writer, sheet_name='KPI Summary', index=False)
                
                # Get workbook and worksheet
                workbook = writer.book
                worksheet = writer.sheets['KPI Summary']
                
                # Format headers
                header_format = workbook.add_format({
                    'bold': True,
                    'bg_color': '#6B2D7B',
                    'font_color': 'white',
                    'border': 1
                })
                
                for col_num, value in enumerate(df_main.columns.values):
                    worksheet.write(0, col_num, value, header_format)
                
                # Status conditional formatting
                status_format_excellent = workbook.add_format({'bg_color': '#10b981'})
                status_format_good = workbook.add_format({'bg_color': '#22c55e'})
                status_format_warning = workbook.add_format({'bg_color': '#eab308'})
                status_format_critical = workbook.add_format({'bg_color': '#ef4444'})
                
                # Auto-fit columns
                for i, col in enumerate(df_main.columns):
                    max_len = max(
                        df_main[col].astype(str).map(len).max(),
                        len(col)
                    ) + 2
                    worksheet.set_column(i, i, max_len)
                
                # Add trends sheet if requested
                if request.include_trends:
                    trends_data = []
                    for item in data:
                        if 'data_points' in item:
                            for dp in item['data_points']:
                                trends_data.append({
                                    'kpi_id': item['id'],
                                    'kpi_name': item['name'],
                                    'date': dp['date'],
                                    'value': dp['value'],
                                    'target': dp['target']
                                })
                    
                    if trends_data:
                        df_trends = pd.DataFrame(trends_data)
                        df_trends.to_excel(writer, sheet_name='Trends', index=False)
                
                # Add metadata sheet
                metadata = pd.DataFrame([
                    {'Property': 'Report Generated', 'Value': datetime.utcnow().isoformat()},
                    {'Property': 'Total KPIs', 'Value': len(data)},
                    {'Property': 'Format', 'Value': 'Excel'},
                    {'Property': 'Generated By', 'Value': 'KPI/SLA Reporting Tool'},
                    {'Property': 'Organization', 'Value': 'Amdocs - Digital COE Gen AI Team'},
                ])
                metadata.to_excel(writer, sheet_name='Metadata', index=False)
            
            return output.getvalue()
            
        except ImportError:
            # Fallback to CSV if pandas/xlsxwriter not available
            return await self._generate_csv(data, request)
    
    async def _generate_csv(
        self,
        data: List[Dict[str, Any]],
        request: ExportRequest
    ) -> bytes:
        """Generate CSV report."""
        import csv
        from io import StringIO
        
        output = StringIO()
        
        if not data:
            return output.getvalue().encode('utf-8')
        
        # Get all keys except data_points
        fieldnames = [k for k in data[0].keys() if k != 'data_points']
        
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        
        for row in data:
            row_data = {k: v for k, v in row.items() if k != 'data_points'}
            writer.writerow(row_data)
        
        return output.getvalue().encode('utf-8')
    
    async def _generate_pdf(
        self,
        data: List[Dict[str, Any]],
        request: ExportRequest
    ) -> bytes:
        """Generate PDF report."""
        try:
            from reportlab.lib import colors
            from reportlab.lib.pagesizes import letter, A4
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import inch
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
            from io import BytesIO
            
            output = BytesIO()
            doc = SimpleDocTemplate(output, pagesize=A4)
            elements = []
            styles = getSampleStyleSheet()
            
            # Title
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontSize=24,
                textColor=colors.HexColor('#6B2D7B'),
                spaceAfter=30
            )
            elements.append(Paragraph("KPI/SLA Report", title_style))
            elements.append(Paragraph(
                f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
                styles['Normal']
            ))
            elements.append(Spacer(1, 20))
            
            # Summary table
            summary_data = [
                ['Total KPIs', str(len(data))],
                ['Excellent', str(sum(1 for d in data if d.get('status') == 'excellent'))],
                ['Good', str(sum(1 for d in data if d.get('status') == 'good'))],
                ['Warning', str(sum(1 for d in data if d.get('status') == 'warning'))],
                ['Critical', str(sum(1 for d in data if d.get('status') == 'critical'))],
            ]
            
            summary_table = Table(summary_data, colWidths=[2*inch, 1*inch])
            summary_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f5f5f5')),
                ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 0), (-1, -1), 10),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
                ('TOPPADDING', (0, 0), (-1, -1), 8),
                ('GRID', (0, 0), (-1, -1), 1, colors.white),
            ]))
            elements.append(summary_table)
            elements.append(Spacer(1, 30))
            
            # KPI Details table
            elements.append(Paragraph("KPI Details", styles['Heading2']))
            elements.append(Spacer(1, 10))
            
            # Table headers
            table_data = [['KPI Name', 'Category', 'Current', 'Target', 'Status', 'Trend']]
            
            # Status colors
            status_colors = {
                'excellent': colors.HexColor('#10b981'),
                'good': colors.HexColor('#22c55e'),
                'warning': colors.HexColor('#eab308'),
                'critical': colors.HexColor('#ef4444'),
                'na': colors.gray
            }
            
            for item in data:
                table_data.append([
                    item.get('short_name', item.get('name', '')),
                    item.get('category', ''),
                    f"{item.get('current_value', 'N/A')}{item.get('unit', '')}",
                    f"{item.get('sla_target', '')}{item.get('unit', '')}",
                    item.get('status', 'na').upper(),
                    f"{item.get('trend_percentage', 0):+.1f}%"
                ])
            
            detail_table = Table(
                table_data,
                colWidths=[2*inch, 1.2*inch, 1*inch, 1*inch, 0.8*inch, 0.8*inch]
            )
            
            # Table styling
            style_commands = [
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6B2D7B')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
            ]
            
            # Add status cell coloring
            for i, item in enumerate(data, start=1):
                status = item.get('status', 'na')
                if status in status_colors:
                    style_commands.append(
                        ('BACKGROUND', (4, i), (4, i), status_colors[status])
                    )
                    if status in ['excellent', 'good', 'critical']:
                        style_commands.append(
                            ('TEXTCOLOR', (4, i), (4, i), colors.white)
                        )
            
            detail_table.setStyle(TableStyle(style_commands))
            elements.append(detail_table)
            
            # Footer
            elements.append(Spacer(1, 30))
            footer_style = ParagraphStyle(
                'Footer',
                parent=styles['Normal'],
                fontSize=8,
                textColor=colors.gray
            )
            elements.append(Paragraph(
                "© 2026 Digital COE Gen AI Team - Amdocs | KPI/SLA Reporting Tool",
                footer_style
            ))
            
            doc.build(elements)
            return output.getvalue()
            
        except ImportError:
            # Return error message as bytes if reportlab not available
            return b"PDF generation requires reportlab library. Please install it."
    
    async def get_export_formats(self) -> List[Dict[str, str]]:
        """Get available export formats."""
        return [
            {"id": "excel", "name": "Excel (.xlsx)", "mime": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
            {"id": "csv", "name": "CSV (.csv)", "mime": "text/csv"},
            {"id": "pdf", "name": "PDF (.pdf)", "mime": "application/pdf"},
        ]

