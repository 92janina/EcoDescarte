USE ecodescarte;

SET @tem_icone = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'categorias_residuos' AND column_name = 'icone'
);
SET @sql_icone = IF(@tem_icone = 0,
  'ALTER TABLE categorias_residuos ADD COLUMN icone VARCHAR(30) NOT NULL DEFAULT ''plastico''',
  'SELECT 1'
);
PREPARE stmt_icone FROM @sql_icone;
EXECUTE stmt_icone;
DEALLOCATE PREPARE stmt_icone;

SET @tem_cor = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'categorias_residuos' AND column_name = 'cor'
);
SET @sql_cor = IF(@tem_cor = 0,
  'ALTER TABLE categorias_residuos ADD COLUMN cor CHAR(7) NOT NULL DEFAULT ''#059669''',
  'SELECT 1'
);
PREPARE stmt_cor FROM @sql_cor;
EXECUTE stmt_cor;
DEALLOCATE PREPARE stmt_cor;

SET @tem_borda = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'categorias_residuos' AND column_name = 'borda'
);
SET @sql_borda = IF(@tem_borda = 0,
  'ALTER TABLE categorias_residuos ADD COLUMN borda CHAR(7) NOT NULL DEFAULT ''#10b981''',
  'SELECT 1'
);
PREPARE stmt_borda FROM @sql_borda;
EXECUTE stmt_borda;
DEALLOCATE PREPARE stmt_borda;

UPDATE categorias_residuos
SET icone = CASE nome
  WHEN 'Eletrônicos' THEN 'eletronicos'
  WHEN 'Pilhas e Baterias' THEN 'pilhas'
  WHEN 'Óleo de Cozinha' THEN 'oleo'
  WHEN 'Vidro' THEN 'vidro'
  WHEN 'Plástico' THEN 'plastico'
  WHEN 'Papel e Papelão' THEN 'papel'
  ELSE icone
END,
cor = CASE nome
  WHEN 'Eletrônicos' THEN '#9333ea'
  WHEN 'Pilhas e Baterias' THEN '#65a30d'
  WHEN 'Óleo de Cozinha' THEN '#92400e'
  WHEN 'Vidro' THEN '#059669'
  WHEN 'Plástico' THEN '#ea580c'
  WHEN 'Papel e Papelão' THEN '#0284c7'
  ELSE cor
END,
borda = CASE nome
  WHEN 'Eletrônicos' THEN '#a855f7'
  WHEN 'Pilhas e Baterias' THEN '#84cc16'
  WHEN 'Óleo de Cozinha' THEN '#b45309'
  WHEN 'Vidro' THEN '#10b981'
  WHEN 'Plástico' THEN '#f97316'
  WHEN 'Papel e Papelão' THEN '#0ea5e9'
  ELSE borda
END
WHERE cor = '#059669' AND borda = '#10b981' AND icone = 'plastico';
