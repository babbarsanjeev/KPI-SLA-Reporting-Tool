"""
Export API Routes
Digital COE Gen AI Team - Amdocs
"""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
import io

from ...database import get_db
from ...services.export_service import ExportService
from ...schemas.kpi import ExportRequest

router = APIRouter()


@router.get("/formats")
async def get_export_formats(
    db: AsyncSession = Depends(get_db)
):
    """Get available export formats."""
    service = ExportService(db)
    return await service.get_export_formats()


@router.post("/dashboard")
async def export_dashboard(
    request: ExportRequest,
    db: AsyncSession = Depends(get_db)
):
    """Export dashboard data in the requested format."""
    service = ExportService(db)
    
    try:
        data = await service.export_dashboard(request)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    # Determine content type and filename
    content_types = {
        "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "csv": "text/csv",
        "pdf": "application/pdf"
    }
    
    extensions = {
        "excel": "xlsx",
        "csv": "csv",
        "pdf": "pdf"
    }
    
    content_type = content_types.get(request.format, "application/octet-stream")
    extension = extensions.get(request.format, "bin")
    filename = f"kpi_report.{extension}"
    
    return StreamingResponse(
        io.BytesIO(data),
        media_type=content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.post("/kpi/{kpi_id}")
async def export_kpi_details(
    kpi_id: str,
    request: ExportRequest,
    db: AsyncSession = Depends(get_db)
):
    """Export details for a specific KPI."""
    # Override to only include the specified KPI
    request.kpi_ids = [kpi_id]
    
    service = ExportService(db)
    
    try:
        data = await service.export_dashboard(request)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    # Determine content type and filename
    content_types = {
        "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "csv": "text/csv",
        "pdf": "application/pdf"
    }
    
    extensions = {
        "excel": "xlsx",
        "csv": "csv",
        "pdf": "pdf"
    }
    
    content_type = content_types.get(request.format, "application/octet-stream")
    extension = extensions.get(request.format, "bin")
    filename = f"kpi_{kpi_id}_report.{extension}"
    
    return StreamingResponse(
        io.BytesIO(data),
        media_type=content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )

