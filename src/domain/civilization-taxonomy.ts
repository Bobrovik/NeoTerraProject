export type TaxonomyEntry = {
  id: string
  name: string
  nameRu: string
}

export type TaxonomyCategory = TaxonomyEntry & {
  subcategories: TaxonomyEntry[]
}

export const civilizationTaxonomy: TaxonomyCategory[] = [
  category('water', 'Water and water resources', 'Вода и водные ресурсы', [
    ['surface-freshwater', 'Surface freshwater', 'Поверхностная пресная вода'],
    ['groundwater', 'Groundwater', 'Подземные воды'],
    ['potable', 'Potable water', 'Питьевая вода'],
    ['process', 'Process water', 'Техническая вода'],
    ['wastewater', 'Wastewater', 'Сточные воды'],
    ['atmospheric', 'Atmospheric water', 'Атмосферная вода'],
  ]),
  category('atmosphere', 'Atmosphere and gases', 'Атмосфера и газы', [
    ['air', 'Air', 'Воздух'],
    ['oxygen', 'Oxygen', 'Кислород'],
    ['nitrogen', 'Nitrogen', 'Азот'],
    ['carbon-dioxide', 'Carbon dioxide', 'Диоксид углерода'],
    ['hydrogen', 'Hydrogen', 'Водород'],
    ['industrial-gases', 'Industrial gases', 'Промышленные газы'],
  ]),
  category('soil-land', 'Soil and land resources', 'Почва и земельные ресурсы', [
    ['topsoil', 'Topsoil', 'Верхний слой почвы'],
    ['arable-land', 'Arable land', 'Пахотная земля'],
    ['urban-land', 'Urban land', 'Городская земля'],
    ['contaminated-land', 'Contaminated land', 'Загрязнённая земля'],
  ]),
  category('minerals', 'Minerals and natural deposits', 'Минералы и природные залежи', [
    ['construction-stone', 'Construction stone', 'Строительный камень'],
    ['sand-gravel', 'Sand and gravel', 'Песок и гравий'],
    ['industrial-minerals', 'Industrial minerals', 'Индустриальные минералы'],
    ['evaporites', 'Evaporites', 'Эвапориты'],
    ['phosphate', 'Phosphate', 'Фосфаты'],
    ['fossil-hydrocarbons', 'Fossil hydrocarbons', 'Ископаемые углеводороды'],
  ]),
  category('metals', 'Metals and alloys', 'Металлы и сплавы', [
    ['iron-steel', 'Iron and steel', 'Железо и сталь'],
    ['aluminum', 'Aluminum', 'Алюминий'],
    ['copper', 'Copper', 'Медь'],
    ['other-metals', 'Other metals', 'Другие металлы'],
    ['alloys', 'Alloys', 'Сплавы'],
  ]),
  category('nonmetals', 'Non-metallic materials', 'Неметаллические материалы', [
    ['glass', 'Glass', 'Стекло'],
    ['ceramics', 'Ceramics', 'Керамика'],
    ['polymers', 'Polymers', 'Полимеры'],
    ['composites', 'Composites', 'Композиты'],
  ]),
  category('organic', 'Organic materials', 'Органические материалы', [
    ['timber', 'Timber', 'Древесина'],
    ['plant-fiber', 'Plant fiber', 'Растительное волокно'],
    ['natural-rubber', 'Natural rubber', 'Натуральный каучук'],
  ]),
  category('agriculture', 'Agriculture', 'Сельское хозяйство', [
    ['seed', 'Seed', 'Семена'],
    ['feed', 'Feed', 'Корма'],
    ['fertilizer', 'Fertilizer', 'Удобрения'],
    ['amendments', 'Soil amendments', 'Почвенные добавки'],
    ['irrigation', 'Irrigation capacity', 'Оросительная мощность'],
  ]),
  category('food', 'Food resources', 'Пищевые ресурсы', [
    ['staples', 'Staple foods', 'Основные продукты'],
    ['animal-products', 'Animal products', 'Продукты животного происхождения'],
    ['stored-food', 'Stored food', 'Запас продовольствия'],
  ]),
  category('energy-stocks', 'Energy resources', 'Энергетические ресурсы', [
    ['solar', 'Solar radiation', 'Солнечное излучение'],
    ['wind', 'Wind', 'Ветер'],
    ['hydro', 'Hydro flow', 'Водный поток'],
    ['biomass', 'Biomass', 'Биомасса'],
    ['geothermal', 'Geothermal heat', 'Геотермальное тепло'],
    ['fossil', 'Fossil fuels', 'Ископаемое топливо'],
    ['nuclear', 'Nuclear fuel', 'Ядерное топливо'],
  ]),
  category('energy-infrastructure', 'Energy infrastructure', 'Энергетическая инфраструктура', [
    ['generation', 'Generation', 'Генерация'],
    ['heat', 'Heat supply', 'Теплоснабжение'],
    ['storage', 'Energy storage', 'Накопление энергии'],
    ['grids', 'Grids', 'Сети'],
    ['carrier', 'Energy carrier', 'Энергоноситель'],
  ]),
  category('construction', 'Construction materials', 'Строительные материалы', [
    ['cement', 'Cement', 'Цемент'],
    ['concrete', 'Concrete', 'Бетон'],
    ['structural-timber', 'Structural timber', 'Конструкционная древесина'],
    ['masonry', 'Masonry', 'Каменная кладка'],
    ['insulation', 'Insulation', 'Теплоизоляция'],
  ]),
  category('industrial-materials', 'Industrial materials', 'Промышленные материалы', [
    ['reagents', 'Reagents', 'Реагенты'],
    ['process-chemicals', 'Process chemicals', 'Технологические химикаты'],
    ['industrial-water', 'Industrial water', 'Промышленная вода'],
  ]),
  category('industrial-equipment', 'Industrial equipment', 'Промышленное оборудование', [
    ['machine-tools', 'Machine tools', 'Станки'],
    ['process-plant', 'Process plant', 'Технологические установки'],
    ['robotics', 'Robotics', 'Робототехника'],
  ]),
  category('production-capacity', 'Manufacturing and production capacities', 'Производство и производственные мощности', [
    ['fabrication', 'Fabrication', 'Изготовление'],
    ['assembly', 'Assembly', 'Сборка'],
    ['recycling', 'Recycling capacity', 'Мощность переработки'],
    ['automation', 'Automated production', 'Автоматизированное производство'],
  ]),
  category('transport', 'Transportation resources', 'Транспортные ресурсы', [
    ['roads', 'Roads', 'Дороги'],
    ['rail', 'Rail', 'Железные дороги'],
    ['ports', 'Ports', 'Порты'],
    ['vehicles', 'Vehicles', 'Транспортные средства'],
    ['freight', 'Freight capacity', 'Грузовая мощность'],
  ]),
  category('urban-infrastructure', 'Urban infrastructure', 'Городская инфраструктура', [
    ['water-supply', 'Water supply', 'Водоснабжение'],
    ['sanitation', 'Sanitation', 'Канализация'],
    ['waste', 'Waste handling', 'Обращение с отходами'],
    ['communications', 'Communications', 'Связь'],
    ['buildings', 'Buildings', 'Здания'],
    ['circular', 'Circular material flow', 'Круговой материальный поток'],
  ]),
  category('healthcare', 'Healthcare and medical resources', 'Здравоохранение и медицинские ресурсы', [
    ['facilities', 'Clinical facilities', 'Клинические учреждения'],
    ['medicines', 'Medicines', 'Лекарства'],
    ['devices', 'Medical devices', 'Медицинские изделия'],
    ['public-health', 'Public health capacity', 'Мощность общественного здравоохранения'],
  ]),
  category('biological', 'Biological resources', 'Биологические ресурсы', [
    ['crops', 'Cultivated crops', 'Культурные растения'],
    ['livestock', 'Livestock', 'Сельскохозяйственные животные'],
    ['fisheries', 'Fisheries', 'Рыбные ресурсы'],
    ['pollinators', 'Pollinators', 'Опылители'],
  ]),
  category('ecosystems', 'Ecosystems and biodiversity', 'Экосистемы и биоразнообразие', [
    ['forests', 'Forests', 'Леса'],
    ['freshwater-ecosystems', 'Freshwater ecosystems', 'Пресноводные экосистемы'],
    ['urban-green', 'Urban green systems', 'Городские зелёные системы'],
    ['soil-biota', 'Soil biota', 'Почвенная биота'],
  ]),
  category('information', 'Information and computing resources', 'Информационные и вычислительные ресурсы', [
    ['data', 'Data', 'Данные'],
    ['software', 'Software', 'Программное обеспечение'],
    ['computing', 'Computing capacity', 'Вычислительная мощность'],
    ['control', 'Control systems', 'Системы управления'],
  ]),
  category('space', 'Space resources', 'Космические ресурсы', [
    ['orbital-access', 'Orbital access', 'Доступ на орбиту'],
    ['remote-sensing', 'Remote sensing', 'Дистанционное зондирование'],
    ['off-world', 'Off-world materials', 'Внеземные материалы'],
  ]),
]

function category(id: string, name: string, nameRu: string, rows: Array<[string, string, string]>): TaxonomyCategory {
  return {
    id,
    name,
    nameRu,
    subcategories: rows.map(([subId, subName, subNameRu]) => ({ id: subId, name: subName, nameRu: subNameRu })),
  }
}

export function taxonomyCategory(id: string): TaxonomyCategory | undefined {
  return civilizationTaxonomy.find((item) => item.id === id)
}

export function taxonomyLabel(id: string, language: 'en' | 'ru'): string {
  const category = taxonomyCategory(id)
  if (category) {
    return language === 'ru' ? category.nameRu : category.name
  }
  for (const group of civilizationTaxonomy) {
    const subcategory = group.subcategories.find((item) => item.id === id)
    if (subcategory) {
      return language === 'ru' ? subcategory.nameRu : subcategory.name
    }
  }
  return id
}
