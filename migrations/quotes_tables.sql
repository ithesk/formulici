-- Migration: Create quotes and quote_lines tables
-- Description: Tables for managing quotations with line items

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,

  -- Client information
  client_id TEXT,
  client_name TEXT NOT NULL,

  -- Tender/Licitación information (optional)
  tender_id UUID REFERENCES licitaciones(id) ON DELETE SET NULL,
  tender_name TEXT,

  -- Quote details
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  currency TEXT NOT NULL DEFAULT 'DOP',

  -- Totals (stored as TEXT to preserve precision)
  subtotal TEXT NOT NULL DEFAULT '0',
  total_discount TEXT NOT NULL DEFAULT '0',
  total_tax TEXT NOT NULL DEFAULT '0',
  total TEXT NOT NULL DEFAULT '0',

  -- Additional information
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, approved, rejected, expired

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Indexes
  CONSTRAINT quotes_status_check CHECK (status IN ('draft', 'sent', 'approved', 'rejected', 'expired'))
);

-- Create quote_lines table
CREATE TABLE IF NOT EXISTS quote_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,

  -- Line information
  line_number INTEGER NOT NULL,

  -- Product information
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  description TEXT,

  -- Pricing (stored as TEXT to preserve precision)
  quantity TEXT NOT NULL DEFAULT '1',
  unit TEXT NOT NULL DEFAULT 'UND',
  unit_price TEXT NOT NULL DEFAULT '0',
  discount TEXT NOT NULL DEFAULT '0', -- percentage
  tax_rate TEXT NOT NULL DEFAULT '18', -- percentage

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  UNIQUE(quote_id, line_number)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quotes_org_id ON quotes(org_id);
CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_tender_id ON quotes(tender_id);
CREATE INDEX IF NOT EXISTS idx_quote_lines_quote_id ON quote_lines(quote_id);
CREATE INDEX IF NOT EXISTS idx_quote_lines_product_id ON quote_lines(product_id);

-- Create updated_at trigger for quotes
CREATE OR REPLACE FUNCTION update_quotes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER quotes_updated_at_trigger
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION update_quotes_updated_at();

-- Create updated_at trigger for quote_lines
CREATE OR REPLACE FUNCTION update_quote_lines_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER quote_lines_updated_at_trigger
  BEFORE UPDATE ON quote_lines
  FOR EACH ROW
  EXECUTE FUNCTION update_quote_lines_updated_at();

-- Add RLS (Row Level Security) policies
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_lines ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view quotes from their organization
CREATE POLICY quotes_select_policy ON quotes
  FOR SELECT
  USING (
    org_id IN (
      SELECT empresa_id
      FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
    )
  );

-- Policy: Users can insert quotes for their organization
CREATE POLICY quotes_insert_policy ON quotes
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT empresa_id
      FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
    )
  );

-- Policy: Users can update quotes from their organization
CREATE POLICY quotes_update_policy ON quotes
  FOR UPDATE
  USING (
    org_id IN (
      SELECT empresa_id
      FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
    )
  );

-- Policy: Users can delete quotes from their organization
CREATE POLICY quotes_delete_policy ON quotes
  FOR DELETE
  USING (
    org_id IN (
      SELECT empresa_id
      FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
    )
  );

-- Policy: Users can view quote lines from their organization's quotes
CREATE POLICY quote_lines_select_policy ON quote_lines
  FOR SELECT
  USING (
    quote_id IN (
      SELECT id FROM quotes
      WHERE org_id IN (
        SELECT empresa_id
        FROM usuarios_empresa
        WHERE usuario_id = auth.uid()
      )
    )
  );

-- Policy: Users can insert quote lines for their organization's quotes
CREATE POLICY quote_lines_insert_policy ON quote_lines
  FOR INSERT
  WITH CHECK (
    quote_id IN (
      SELECT id FROM quotes
      WHERE org_id IN (
        SELECT empresa_id
        FROM usuarios_empresa
        WHERE usuario_id = auth.uid()
      )
    )
  );

-- Policy: Users can update quote lines from their organization's quotes
CREATE POLICY quote_lines_update_policy ON quote_lines
  FOR UPDATE
  USING (
    quote_id IN (
      SELECT id FROM quotes
      WHERE org_id IN (
        SELECT empresa_id
        FROM usuarios_empresa
        WHERE usuario_id = auth.uid()
      )
    )
  );

-- Policy: Users can delete quote lines from their organization's quotes
CREATE POLICY quote_lines_delete_policy ON quote_lines
  FOR DELETE
  USING (
    quote_id IN (
      SELECT id FROM quotes
      WHERE org_id IN (
        SELECT empresa_id
        FROM usuarios_empresa
        WHERE usuario_id = auth.uid()
      )
    )
  );

-- Comments for documentation
COMMENT ON TABLE quotes IS 'Stores quotations/proposals with calculated totals';
COMMENT ON TABLE quote_lines IS 'Stores individual line items for each quotation';
COMMENT ON COLUMN quotes.status IS 'Quote status: draft, sent, approved, rejected, expired';
COMMENT ON COLUMN quotes.subtotal IS 'Subtotal before discounts and taxes (stored as TEXT for precision)';
COMMENT ON COLUMN quotes.total_discount IS 'Total discount amount (stored as TEXT for precision)';
COMMENT ON COLUMN quotes.total_tax IS 'Total tax amount (stored as TEXT for precision)';
COMMENT ON COLUMN quotes.total IS 'Total amount including taxes and discounts (stored as TEXT for precision)';
