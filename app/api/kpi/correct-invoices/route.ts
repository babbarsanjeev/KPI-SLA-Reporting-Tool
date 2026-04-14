// Correct Invoices KPI API
// Sanjeev Babbar - Amdocs
// Reads and updates data from JSON file

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'correct-invoices-data.json');

// Interface for invoice detail by market
interface InvoiceDetailRecord {
  month: string;
  monthLabel: string;
  accountsInvoiced: number;
  accountsFirstIteration: number;
  numberOfIterations: number;
  numberOfRejects: number;
  rejectDeliveryDate: string;
  successRate: number;
}

interface MarketData {
  name: string;
  description: string;
  data: InvoiceDetailRecord[];
}

interface CorrectInvoicesData {
  dcM20BC: MarketData;
  anuM01BC: MarketData;
}

// Read data from JSON file
function readData(): CorrectInvoicesData {
  try {
    const fileContent = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error('Error reading correct invoices data:', error);
    throw new Error('Failed to read data file');
  }
}

// Write data to JSON file
function writeData(data: CorrectInvoicesData): void {
  try {
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing correct invoices data:', error);
    throw new Error('Failed to write data file');
  }
}

// GET - Fetch all correct invoices data
export async function GET() {
  try {
    const data = readData();
    
    // Calculate latest records
    const latestDC = data.dcM20BC.data[data.dcM20BC.data.length - 1];
    const latestANU = data.anuM01BC.data[data.anuM01BC.data.length - 1];
    
    return NextResponse.json({
      success: true,
      data: {
        dcM20BC: data.dcM20BC,
        anuM01BC: data.anuM01BC,
        latestDC,
        latestANU,
      },
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch correct invoices data' },
      { status: 500 }
    );
  }
}

// PUT - Update a specific record
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { market, month, updates } = body;
    
    if (!market || !month || !updates) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: market, month, updates' },
        { status: 400 }
      );
    }
    
    if (market !== 'dcM20BC' && market !== 'anuM01BC') {
      return NextResponse.json(
        { success: false, error: 'Invalid market. Must be dcM20BC or anuM01BC' },
        { status: 400 }
      );
    }
    
    const data = readData();
    const marketData = data[market as keyof CorrectInvoicesData];
    
    // Find the record to update
    const recordIndex = marketData.data.findIndex(r => r.month === month);
    
    if (recordIndex === -1) {
      return NextResponse.json(
        { success: false, error: `Record not found for month: ${month}` },
        { status: 404 }
      );
    }
    
    // Update the record
    marketData.data[recordIndex] = {
      ...marketData.data[recordIndex],
      ...updates,
    };
    
    // Save the updated data
    writeData(data);
    
    return NextResponse.json({
      success: true,
      message: 'Record updated successfully',
      updatedRecord: marketData.data[recordIndex],
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update record' },
      { status: 500 }
    );
  }
}

// POST - Add a new record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { market, record } = body;
    
    if (!market || !record) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: market, record' },
        { status: 400 }
      );
    }
    
    if (market !== 'dcM20BC' && market !== 'anuM01BC') {
      return NextResponse.json(
        { success: false, error: 'Invalid market. Must be dcM20BC or anuM01BC' },
        { status: 400 }
      );
    }
    
    // Validate required fields
    const requiredFields = ['month', 'monthLabel', 'accountsInvoiced', 'accountsFirstIteration', 'numberOfIterations', 'numberOfRejects', 'rejectDeliveryDate', 'successRate'];
    for (const field of requiredFields) {
      if (record[field] === undefined) {
        return NextResponse.json(
          { success: false, error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    const data = readData();
    const marketData = data[market as keyof CorrectInvoicesData];
    
    // Check if record already exists
    const existingIndex = marketData.data.findIndex(r => r.month === record.month);
    if (existingIndex !== -1) {
      return NextResponse.json(
        { success: false, error: `Record already exists for month: ${record.month}. Use PUT to update.` },
        { status: 409 }
      );
    }
    
    // Add the new record and sort by month
    marketData.data.push(record);
    marketData.data.sort((a, b) => a.month.localeCompare(b.month));
    
    // Save the updated data
    writeData(data);
    
    return NextResponse.json({
      success: true,
      message: 'Record added successfully',
      newRecord: record,
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to add record' },
      { status: 500 }
    );
  }
}

// DELETE - Remove a record
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const market = searchParams.get('market');
    const month = searchParams.get('month');
    
    if (!market || !month) {
      return NextResponse.json(
        { success: false, error: 'Missing required query params: market, month' },
        { status: 400 }
      );
    }
    
    if (market !== 'dcM20BC' && market !== 'anuM01BC') {
      return NextResponse.json(
        { success: false, error: 'Invalid market. Must be dcM20BC or anuM01BC' },
        { status: 400 }
      );
    }
    
    const data = readData();
    const marketData = data[market as keyof CorrectInvoicesData];
    
    const recordIndex = marketData.data.findIndex(r => r.month === month);
    
    if (recordIndex === -1) {
      return NextResponse.json(
        { success: false, error: `Record not found for month: ${month}` },
        { status: 404 }
      );
    }
    
    // Remove the record
    const deletedRecord = marketData.data.splice(recordIndex, 1)[0];
    
    // Save the updated data
    writeData(data);
    
    return NextResponse.json({
      success: true,
      message: 'Record deleted successfully',
      deletedRecord,
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete record' },
      { status: 500 }
    );
  }
}

