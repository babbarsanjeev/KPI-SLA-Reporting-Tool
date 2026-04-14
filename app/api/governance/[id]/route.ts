// Governance API - Individual Record Operations
// PUT: Update report or delivery
// DELETE: Delete report or delivery

import { NextRequest, NextResponse } from 'next/server';
import {
  updateReport,
  deleteReport,
  updateDelivery,
  deleteDelivery,
  markDelivered,
} from '@/lib/governance/storage';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { type, action, data } = body;
    const { id } = params;

    if (type === 'report') {
      const updated = await updateReport(id, data);
      if (!updated) {
        return NextResponse.json(
          { success: false, error: 'Report not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: updated });
    } else if (type === 'delivery') {
      if (action === 'markDelivered') {
        const { actualDeliveryDate, deliveredBy, notes, comments } = data;
        const updated = await markDelivered(id, actualDeliveryDate, deliveredBy, notes, comments);
        if (!updated) {
          return NextResponse.json(
            { success: false, error: 'Delivery not found' },
            { status: 404 }
          );
        }
        return NextResponse.json({ success: true, data: updated });
      } else if (action === 'update') {
        // Update delivery with provided fields
        const updated = await updateDelivery(id, {
          actualDeliveryDate: data.actualDeliveryDate || null,
          deliveredBy: data.deliveredBy,
          notes: data.notes,
          comments: data.comments,
        });
        if (!updated) {
          return NextResponse.json(
            { success: false, error: 'Delivery not found' },
            { status: 404 }
          );
        }
        return NextResponse.json({ success: true, data: updated });
      } else {
        const updated = await updateDelivery(id, data);
        if (!updated) {
          return NextResponse.json(
            { success: false, error: 'Delivery not found' },
            { status: 404 }
          );
        }
        return NextResponse.json({ success: true, data: updated });
      }
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid type' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Governance API PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update record' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'report';
    const { id } = params;

    let deleted = false;
    if (type === 'report') {
      deleted = await deleteReport(id);
    } else if (type === 'delivery') {
      deleted = await deleteDelivery(id);
    }

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'Record deleted' });
  } catch (error) {
    console.error('Governance API DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete record' },
      { status: 500 }
    );
  }
}

