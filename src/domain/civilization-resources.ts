import type { CatalogCard, CatalogLink, CivilizationModel, ResourceClass } from './resource-catalog'

export type BuiltinResource = {
  id: string
  name: string
  nameRu: string
  category: string
  subcategory: string
  resourceClass: ResourceClass
  civilization: CivilizationModel
  summary: string
  applications: string[]
  related: string[]
  dependsOn: string[]
}

const conceptual = 'Conceptual requirement of a resource-based city model associated with Jacque Fresco and The Venus Project. It is not an installed technology and not a measured scientific result.'

const builtinStamp = '2026-01-01T00:00:00.000Z'

function resource(
  id: string,
  name: string,
  nameRu: string,
  category: string,
  subcategory: string,
  resourceClass: ResourceClass,
  civilization: CivilizationModel,
  summary: string,
  applications: string[],
  related: string[] = [],
  dependsOn: string[] = [],
): BuiltinResource {
  return {
    id,
    name,
    nameRu,
    category,
    subcategory,
    resourceClass,
    civilization,
    summary: civilization === 'future' ? `${summary} ${conceptual}` : summary,
    applications,
    related,
    dependsOn,
  }
}

export const builtinResources: BuiltinResource[] = [
  resource('resource:water.surface-freshwater', 'Surface freshwater', 'Поверхностная пресная вода', 'water', 'surface-freshwater', 'stock', 'both', 'Fresh water in rivers, lakes, and reservoirs that a city can draw on.', ['drinking supply', 'irrigation', 'industry'], ['resource:potable-water', 'resource:ecosystem.freshwater']),
  resource('resource:water.groundwater', 'Groundwater', 'Подземные воды', 'water', 'groundwater', 'stock', 'both', 'Water held in aquifers beneath the land surface.', ['drinking supply', 'irrigation'], ['resource:potable-water', 'resource:soil.topsoil']),
  resource('resource:potable-water', 'Potable water', 'Питьевая вода', 'water', 'potable', 'product', 'both', 'Water treated to a drinking-water standard. The same id is the city flow type for potable water.', ['drinking', 'food preparation', 'healthcare'], ['resource:urban.water-supply'], ['resource:water.surface-freshwater', 'resource:electricity']),
  resource('resource:water.process', 'Process water', 'Техническая вода', 'water', 'process', 'product', 'both', 'Water used in a process where drinking quality is not required.', ['cooling', 'washing', 'industry'], ['resource:industrial.water'], ['resource:water.surface-freshwater']),
  resource('resource:water.wastewater', 'Wastewater', 'Сточные воды', 'water', 'wastewater', 'stock', 'both', 'Used water collected from buildings and processes before or after treatment.', ['sanitation', 'reuse'], ['resource:urban.sanitation', 'resource:water.process']),
  resource('resource:water.atmospheric', 'Atmospheric water', 'Атмосферная вода', 'water', 'atmospheric', 'stock', 'both', 'Water present as vapor, cloud, or precipitation.', ['climate', 'freshwater renewal'], ['resource:atmosphere.air', 'resource:water.surface-freshwater']),
  resource('resource:atmosphere.air', 'Air', 'Воздух', 'atmosphere', 'air', 'stock', 'both', 'The gaseous mixture of the lower atmosphere that people and combustion processes use.', ['breathing', 'combustion', 'pneumatics'], ['resource:atmosphere.oxygen', 'resource:atmosphere.nitrogen']),
  resource('resource:atmosphere.oxygen', 'Oxygen', 'Кислород', 'atmosphere', 'oxygen', 'stock', 'both', 'The atmospheric gas used in respiration and many oxidation processes.', ['respiration', 'medicine', 'industry'], ['resource:atmosphere.air', 'resource:health.facilities']),
  resource('resource:atmosphere.nitrogen', 'Nitrogen', 'Азот', 'atmosphere', 'nitrogen', 'stock', 'both', 'The main atmospheric gas, also separated for industrial use.', ['industry', 'food packaging', 'agriculture'], ['resource:atmosphere.air', 'resource:agriculture.fertilizer']),
  resource('resource:atmosphere.carbon-dioxide', 'Carbon dioxide', 'Диоксид углерода', 'atmosphere', 'carbon-dioxide', 'stock', 'both', 'A trace atmospheric gas that plants use and that combustion and respiration release.', ['plant growth', 'industry', 'atmosphere'], ['resource:bio.crops', 'resource:atmosphere.air']),
  resource('resource:atmosphere.hydrogen', 'Hydrogen', 'Водород', 'atmosphere', 'hydrogen', 'material', 'both', 'Hydrogen handled as an industrial gas or energy carrier. A city inventory does not treat it as a free atmospheric stock.', ['industry', 'energy carrier'], ['resource:electricity', 'resource:atmosphere.industrial-gases']),
  resource('resource:atmosphere.industrial-gases', 'Industrial gases', 'Промышленные газы', 'atmosphere', 'industrial-gases', 'product', 'both', 'Separated or synthesized gases supplied to industry and healthcare.', ['welding', 'medicine', 'process industry'], ['resource:atmosphere.oxygen', 'resource:atmosphere.nitrogen']),
  resource('resource:soil.topsoil', 'Topsoil', 'Верхний слой почвы', 'soil-land', 'topsoil', 'stock', 'both', 'The upper soil layer that supports most cultivated plants.', ['agriculture', 'urban planting'], ['resource:ecosystem.soil-biota', 'resource:soil.arable-land']),
  resource('resource:soil.arable-land', 'Arable land', 'Пахотная земля', 'soil-land', 'arable-land', 'stock', 'both', 'Land that can be used to grow crops.', ['agriculture'], ['resource:soil.topsoil', 'resource:bio.crops']),
  resource('resource:soil.urban-land', 'Urban land', 'Городская земля', 'soil-land', 'urban-land', 'stock', 'both', 'Land occupied by a city and its immediate built uses.', ['buildings', 'infrastructure', 'open space'], ['resource:urban.buildings', 'resource:transport.roads']),
  resource('resource:soil.contaminated-land', 'Contaminated land', 'Загрязнённая земля', 'soil-land', 'contaminated-land', 'stock', 'both', 'Land whose soil or fill carries contamination that limits use until it is managed.', ['remediation', 'land-use limits'], ['resource:soil.urban-land', 'resource:urban.waste']),
  resource('resource:mineral.construction-stone', 'Construction stone', 'Строительный камень', 'minerals', 'construction-stone', 'stock', 'both', 'Rock extracted for building and civil works.', ['construction', 'aggregate'], ['resource:construction.masonry', 'resource:mineral.sand-gravel']),
  resource('resource:mineral.sand-gravel', 'Sand and gravel', 'Песок и гравий', 'minerals', 'sand-gravel', 'stock', 'both', 'Granular mineral material used in concrete, fill, and filters.', ['concrete', 'fill', 'filtration'], ['resource:construction.concrete']),
  resource('resource:mineral.industrial-minerals', 'Industrial minerals', 'Индустриальные минералы', 'minerals', 'industrial-minerals', 'stock', 'both', 'Non-fuel, non-metal minerals used as process inputs. This record is the class, not a reserve estimate.', ['industry', 'construction', 'agriculture'], ['resource:industrial.reagents']),
  resource('resource:mineral.evaporites', 'Evaporites', 'Эвапориты', 'minerals', 'evaporites', 'stock', 'both', 'Salts and related minerals left by evaporation, including those used for chemicals.', ['chemicals', 'food processing', 'de-icing'], ['resource:industrial.process-chemicals']),
  resource('resource:mineral.phosphate', 'Phosphate rock', 'Фосфатная порода', 'minerals', 'phosphate', 'stock', 'both', 'Phosphate-bearing rock used to make phosphorus fertilizers. No reserve figure is stored here.', ['fertilizer'], ['resource:agriculture.fertilizer']),
  resource('resource:mineral.fossil-hydrocarbons', 'Fossil hydrocarbons', 'Ископаемые углеводороды', 'minerals', 'fossil-hydrocarbons', 'stock', 'present', 'Geological stocks of coal, petroleum, and natural gas. This record is the deposit class, not a reserve or a production rate.', ['fuel', 'chemical feedstock'], ['resource:energy.fossil-fuel']),
  resource('resource:metal.iron-steel', 'Iron and steel', 'Железо и сталь', 'metals', 'iron-steel', 'material', 'both', 'Iron and the steels made from it, used as structural and mechanical material.', ['structures', 'machinery', 'vehicles'], ['resource:construction.masonry', 'resource:equipment.machine-tools'], ['resource:electricity']),
  resource('resource:metal.aluminum', 'Aluminum', 'Алюминий', 'metals', 'aluminum', 'material', 'both', 'Aluminum metal used where low mass or corrosion resistance matters.', ['transport', 'buildings', 'packaging'], ['resource:metal.alloys'], ['resource:electricity']),
  resource('resource:metal.copper', 'Copper', 'Медь', 'metals', 'copper', 'material', 'both', 'Copper metal used mainly as an electrical and heat conductor.', ['grids', 'electronics', 'plumbing'], ['resource:energy.grid', 'resource:information.computing']),
  resource('resource:metal.other-metals', 'Other industrial metals', 'Другие промышленные металлы', 'metals', 'other-metals', 'material', 'both', 'Metals other than iron, aluminum, and copper that industry uses in smaller amounts. Individual elements are not given invented properties here.', ['alloys', 'electronics', 'chemical plant'], ['resource:metal.alloys']),
  resource('resource:metal.alloys', 'Engineering alloys', 'Конструкционные сплавы', 'metals', 'alloys', 'material', 'both', 'Metal mixtures specified for strength, corrosion, or temperature duty.', ['machinery', 'structures', 'vehicles'], ['resource:metal.iron-steel', 'resource:metal.aluminum']),
  resource('resource:material.glass', 'Glass', 'Стекло', 'nonmetals', 'glass', 'material', 'both', 'A non-crystalline solid used for glazing, containers, and some process equipment.', ['buildings', 'packaging', 'laboratory equipment'], ['resource:mineral.sand-gravel']),
  resource('resource:material.ceramics', 'Ceramics', 'Керамика', 'nonmetals', 'ceramics', 'material', 'both', 'Fired mineral products used for building, insulation, and wear surfaces.', ['buildings', 'sanitary ware', 'industry'], ['resource:mineral.industrial-minerals']),
  resource('resource:material.polymers', 'Polymers', 'Полимеры', 'nonmetals', 'polymers', 'material', 'both', 'Synthetic polymer materials used as plastics, films, and parts.', ['packaging', 'pipes', 'parts'], ['resource:energy.fossil-fuel', 'resource:capacity.recycling']),
  resource('resource:material.composites', 'Composites', 'Композиты', 'nonmetals', 'composites', 'material', 'both', 'Materials that combine a fiber and a binder for a structural duty.', ['vehicles', 'construction', 'equipment'], ['resource:organic.plant-fiber', 'resource:material.polymers']),
  resource('resource:organic.timber', 'Timber', 'Древесина', 'organic', 'timber', 'material', 'both', 'Wood harvested for material use. It is not the same record as a forest ecosystem.', ['construction', 'furniture', 'packaging'], ['resource:construction.structural-timber'], ['resource:ecosystem.forests']),
  resource('resource:organic.plant-fiber', 'Plant fiber', 'Растительное волокно', 'organic', 'plant-fiber', 'material', 'both', 'Fibers from plants used for textiles, paper, and reinforcement.', ['textiles', 'paper', 'composites'], ['resource:bio.crops', 'resource:material.composites']),
  resource('resource:organic.natural-rubber', 'Natural rubber', 'Натуральный каучук', 'organic', 'natural-rubber', 'material', 'both', 'Rubber obtained from plants and used for elastic parts.', ['tires', 'seals', 'medical goods'], ['resource:transport.vehicles']),
  resource('resource:agriculture.seed', 'Seed', 'Семена', 'agriculture', 'seed', 'product', 'both', 'Seed and other planting material held for the next crop.', ['crop production'], ['resource:bio.crops'], ['resource:soil.arable-land']),
  resource('resource:agriculture.feed', 'Animal feed', 'Корма', 'agriculture', 'feed', 'product', 'both', 'Feed grown or prepared for livestock.', ['livestock'], ['resource:bio.livestock', 'resource:food.staples']),
  resource('resource:agriculture.fertilizer', 'Fertilizer', 'Удобрения', 'agriculture', 'fertilizer', 'product', 'both', 'Nutrient products applied to support crop growth. No application rate is stored.', ['crop production'], ['resource:mineral.phosphate', 'resource:atmosphere.nitrogen']),
  resource('resource:agriculture.amendments', 'Soil amendments', 'Почвенные добавки', 'agriculture', 'amendments', 'product', 'both', 'Materials added to change soil condition rather than to act as the main nutrient product.', ['soil care', 'crop production'], ['resource:soil.topsoil']),
  resource('resource:agriculture.irrigation', 'Irrigation capacity', 'Оросительная мощность', 'agriculture', 'irrigation', 'capacity', 'both', 'The ability to deliver water to crops. This is a capacity, not a volume of water.', ['crop production'], ['resource:water.surface-freshwater', 'resource:electricity']),
  resource('resource:food.staples', 'Staple foods', 'Основные продукты', 'food', 'staples', 'product', 'both', 'The main plant foods a city stores and distributes.', ['nutrition'], ['resource:food.stored-food'], ['resource:bio.crops']),
  resource('resource:food.animal-products', 'Animal products', 'Продукты животного происхождения', 'food', 'animal-products', 'product', 'both', 'Foods obtained from livestock or fisheries.', ['nutrition'], ['resource:bio.livestock', 'resource:bio.fisheries']),
  resource('resource:food.stored-food', 'Stored food', 'Запас продовольствия', 'food', 'stored-food', 'stock', 'both', 'Food held in storage for later use. No stock quantity is stored on this record.', ['food security', 'distribution'], ['resource:food.staples', 'resource:urban.buildings']),
  resource('resource:energy.solar-radiation', 'Solar radiation', 'Солнечное излучение', 'energy-stocks', 'solar', 'stock', 'both', 'Sunlight available as an energy flow at the city. No irradiance number is stored.', ['electricity', 'heat', 'daylight'], ['resource:energy.generation']),
  resource('resource:energy.wind', 'Wind', 'Ветер', 'energy-stocks', 'wind', 'stock', 'both', 'Moving air that can drive a turbine. No speed or capacity factor is stored.', ['electricity'], ['resource:energy.generation', 'resource:atmosphere.air']),
  resource('resource:energy.hydro-flow', 'Hydro flow', 'Водный поток', 'energy-stocks', 'hydro', 'stock', 'both', 'Moving water that can drive a turbine. This is not a freshwater volume account.', ['electricity'], ['resource:water.surface-freshwater', 'resource:energy.generation']),
  resource('resource:energy.biomass', 'Biomass', 'Биомасса', 'energy-stocks', 'biomass', 'stock', 'both', 'Recent biological material that can be used as a fuel or feedstock.', ['heat', 'electricity', 'materials'], ['resource:bio.crops', 'resource:ecosystem.forests']),
  resource('resource:energy.geothermal-heat', 'Geothermal heat', 'Геотермальное тепло', 'energy-stocks', 'geothermal', 'stock', 'both', 'Heat from the ground that a city can use where the geology allows it.', ['heat', 'electricity'], ['resource:energy.heat-supply']),
  resource('resource:energy.fossil-fuel', 'Fossil fuel', 'Ископаемое топливо', 'energy-stocks', 'fossil', 'stock', 'present', 'Coal, petroleum products, and natural gas prepared as fuel. This is the fuel stock, not a reserve estimate.', ['heat', 'electricity', 'transport'], ['resource:mineral.fossil-hydrocarbons', 'resource:transport.vehicles']),
  resource('resource:energy.nuclear-fuel', 'Nuclear fuel', 'Ядерное топливо', 'energy-stocks', 'nuclear', 'stock', 'present', 'Fuel prepared for a fission reactor. No burnup or inventory figure is stored.', ['electricity'], ['resource:energy.generation']),
  resource('resource:energy.generation', 'Electricity generation', 'Производство электроэнергии', 'energy-infrastructure', 'generation', 'infrastructure', 'both', 'Plant that converts an energy stock into electricity. The record does not choose one technology as the only future source.', ['electricity'], ['resource:electricity'], ['resource:energy.solar-radiation', 'resource:metal.copper']),
  resource('resource:energy.heat-supply', 'Heat supply', 'Теплоснабжение', 'energy-infrastructure', 'heat', 'infrastructure', 'both', 'Plant and networks that deliver heat to buildings and processes.', ['space heat', 'hot water', 'process heat'], ['resource:energy.geothermal-heat', 'resource:urban.buildings']),
  resource('resource:energy.storage', 'Energy storage', 'Накопление энергии', 'energy-infrastructure', 'storage', 'infrastructure', 'both', 'Equipment that stores electricity or heat and returns it later. No capacity figure is stored.', ['grid balance', 'backup'], ['resource:electricity', 'resource:energy.grid']),
  resource('resource:energy.grid', 'Electricity grid', 'Электрическая сеть', 'energy-infrastructure', 'grids', 'infrastructure', 'both', 'The network that moves electricity between generation, storage, and loads.', ['distribution'], ['resource:electricity', 'resource:metal.copper']),
  resource('resource:electricity', 'Electricity', 'Электроэнергия', 'energy-infrastructure', 'carrier', 'product', 'both', 'Electrical energy as the carrier a city distributes. The same id is the city flow type. Power and energy stay different quantities and are not filled in here.', ['lighting', 'motors', 'information systems', 'water supply'], ['resource:energy.grid', 'resource:energy.generation']),
  resource('resource:construction.cement', 'Cement', 'Цемент', 'construction', 'cement', 'material', 'both', 'The powdered binder used to make concrete and mortar.', ['concrete', 'mortar'], ['resource:mineral.industrial-minerals', 'resource:energy.fossil-fuel']),
  resource('resource:construction.concrete', 'Concrete', 'Бетон', 'construction', 'concrete', 'material', 'both', 'A mix of binder and aggregate used for structure and civil works.', ['structures', 'pavement', 'water works'], ['resource:construction.cement', 'resource:mineral.sand-gravel']),
  resource('resource:construction.structural-timber', 'Structural timber', 'Конструкционная древесина', 'construction', 'structural-timber', 'material', 'both', 'Wood graded or engineered for structural use.', ['buildings'], ['resource:organic.timber', 'resource:urban.buildings']),
  resource('resource:construction.masonry', 'Masonry units', 'Каменные изделия', 'construction', 'masonry', 'material', 'both', 'Brick, block, and stone units used in walls and paving.', ['buildings', 'civil works'], ['resource:mineral.construction-stone', 'resource:material.ceramics']),
  resource('resource:construction.insulation', 'Thermal insulation', 'Теплоизоляция', 'construction', 'insulation', 'material', 'both', 'Materials used to slow heat flow through a building envelope.', ['buildings'], ['resource:urban.buildings', 'resource:material.polymers']),
  resource('resource:industrial.reagents', 'Industrial reagents', 'Промышленные реагенты', 'industrial-materials', 'reagents', 'material', 'both', 'Chemical reagents a process consumes. No formula list or hazard inventory is stored.', ['process industry', 'water treatment'], ['resource:urban.water-supply', 'resource:mineral.industrial-minerals']),
  resource('resource:industrial.process-chemicals', 'Process chemicals', 'Технологические химикаты', 'industrial-materials', 'process-chemicals', 'material', 'both', 'Chemicals used as feedstocks or aids in manufacture.', ['manufacturing'], ['resource:mineral.evaporites', 'resource:energy.fossil-fuel']),
  resource('resource:industrial.water', 'Industrial water', 'Промышленная вода', 'industrial-materials', 'industrial-water', 'product', 'both', 'Water supplied to industry at the quality that process needs.', ['cooling', 'washing', 'process'], ['resource:water.process', 'resource:urban.water-supply']),
  resource('resource:equipment.machine-tools', 'Machine tools', 'Станки', 'industrial-equipment', 'machine-tools', 'infrastructure', 'both', 'Machines that cut, form, or finish parts.', ['fabrication'], ['resource:capacity.fabrication', 'resource:metal.iron-steel'], ['resource:electricity']),
  resource('resource:equipment.process-plant', 'Process plant', 'Технологические установки', 'industrial-equipment', 'process-plant', 'infrastructure', 'both', 'Installed equipment that runs a continuous or batch process.', ['manufacturing', 'water treatment', 'energy'], ['resource:capacity.fabrication', 'resource:industrial.process-chemicals']),
  resource('resource:equipment.robotics', 'Industrial robotics', 'Промышленная робототехника', 'industrial-equipment', 'robotics', 'infrastructure', 'both', 'Programmable machines used on a production task. This is existing industrial equipment, not a claim that a city is fully automated.', ['assembly', 'handling'], ['resource:capacity.assembly', 'resource:information.control']),
  resource('resource:capacity.fabrication', 'Fabrication capacity', 'Мощность изготовления', 'production-capacity', 'fabrication', 'capacity', 'both', 'The ability to make parts and materials. This is a capacity, not a count of factories.', ['manufacturing'], ['resource:equipment.machine-tools', 'resource:metal.iron-steel']),
  resource('resource:capacity.assembly', 'Assembly capacity', 'Мощность сборки', 'production-capacity', 'assembly', 'capacity', 'both', 'The ability to assemble parts into products.', ['manufacturing'], ['resource:equipment.robotics', 'resource:capacity.fabrication']),
  resource('resource:capacity.recycling', 'Recycling capacity', 'Мощность переработки', 'production-capacity', 'recycling', 'capacity', 'both', 'The ability to return discarded material to use. No recovery rate is stored.', ['material return', 'waste handling'], ['resource:solid-waste', 'resource:material.polymers']),
  resource('resource:capacity.automated-production', 'Automated city production', 'Автоматизированное городское производство', 'production-capacity', 'automation', 'capacity', 'future', 'A city-scale ability to produce goods with little direct labor, as proposed for a resource-based economy.', ['goods production', 'maintenance'], ['resource:equipment.robotics', 'resource:information.control', 'resource:electricity']),
  resource('resource:transport.roads', 'Roads', 'Дороги', 'transport', 'roads', 'infrastructure', 'both', 'Paved and unpaved routes for wheeled movement inside and around a city.', ['passenger movement', 'freight'], ['resource:construction.concrete', 'resource:soil.urban-land']),
  resource('resource:transport.rail', 'Rail', 'Железные дороги', 'transport', 'rail', 'infrastructure', 'both', 'Track and the fixed works that carry rail vehicles.', ['passenger movement', 'freight'], ['resource:metal.iron-steel', 'resource:electricity']),
  resource('resource:transport.ports', 'Ports', 'Порты', 'transport', 'ports', 'infrastructure', 'both', 'Harbors and terminals where waterborne freight or passengers transfer.', ['freight', 'passenger movement'], ['resource:transport.freight', 'resource:construction.concrete']),
  resource('resource:transport.vehicles', 'Vehicles', 'Транспортные средства', 'transport', 'vehicles', 'product', 'both', 'Road, rail, and water vehicles as a city resource class.', ['passenger movement', 'freight'], ['resource:transport.roads', 'resource:metal.iron-steel']),
  resource('resource:transport.freight', 'Freight capacity', 'Грузовая мощность', 'transport', 'freight', 'capacity', 'both', 'The ability to move goods. This is not a tonnage measurement.', ['distribution', 'industry'], ['resource:transport.vehicles', 'resource:transport.roads']),
  resource('resource:urban.water-supply', 'Water supply system', 'Система водоснабжения', 'urban-infrastructure', 'water-supply', 'infrastructure', 'both', 'The works that take, treat, and deliver water.', ['drinking water', 'process water'], ['resource:potable-water'], ['resource:water.surface-freshwater', 'resource:electricity']),
  resource('resource:urban.sanitation', 'Sanitation system', 'Система канализации', 'urban-infrastructure', 'sanitation', 'infrastructure', 'both', 'The works that collect and treat wastewater.', ['public health', 'water protection'], ['resource:water.wastewater', 'resource:health.public-health']),
  resource('resource:solid-waste', 'Solid waste', 'Твёрдые отходы', 'urban-infrastructure', 'waste', 'stock', 'both', 'Discarded solid material. The same id is the city flow type. No mass is stored.', ['collection', 'recycling', 'disposal'], ['resource:capacity.recycling', 'resource:urban.buildings']),
  resource('resource:urban.communications', 'Communications networks', 'Сети связи', 'urban-infrastructure', 'communications', 'infrastructure', 'both', 'The fixed and radio networks that carry messages and data.', ['coordination', 'information systems'], ['resource:information.data', 'resource:electricity']),
  resource('resource:urban.buildings', 'Buildings', 'Здания', 'urban-infrastructure', 'buildings', 'infrastructure', 'both', 'Enclosed structures that shelter people, work, and stores.', ['housing', 'work', 'storage', 'care'], ['resource:construction.concrete', 'resource:construction.insulation', 'resource:soil.urban-land']),
  resource('resource:urban.circular-flow', 'Circular material flow', 'Круговой материальный поток', 'urban-infrastructure', 'circular', 'capacity', 'future', 'A city arrangement in which discarded material is planned to return as a production input.', ['material return', 'waste reduction'], ['resource:capacity.recycling', 'resource:capacity.automated-production', 'resource:solid-waste']),
  resource('resource:health.facilities', 'Clinical facilities', 'Клинические учреждения', 'healthcare', 'facilities', 'infrastructure', 'both', 'Places equipped to examine and treat people.', ['healthcare'], ['resource:urban.buildings', 'resource:health.medicines', 'resource:potable-water']),
  resource('resource:health.medicines', 'Medicines', 'Лекарства', 'healthcare', 'medicines', 'product', 'both', 'Medicinal products as a supply class. No drug list or dose is stored.', ['treatment'], ['resource:health.facilities', 'resource:industrial.process-chemicals']),
  resource('resource:health.devices', 'Medical devices', 'Медицинские изделия', 'healthcare', 'devices', 'product', 'both', 'Instruments and machines used in care.', ['diagnosis', 'treatment'], ['resource:health.facilities', 'resource:electricity']),
  resource('resource:health.public-health', 'Public health capacity', 'Мощность общественного здравоохранения', 'healthcare', 'public-health', 'capacity', 'both', 'The ability to prevent disease and respond to health risks in a population.', ['prevention', 'emergency response'], ['resource:urban.sanitation', 'resource:potable-water', 'resource:information.data']),
  resource('resource:bio.crops', 'Cultivated crops', 'Культурные растения', 'biological', 'crops', 'stock', 'both', 'Plants grown for food, fiber, or other use. This is not a species list.', ['food', 'fiber', 'feed'], ['resource:food.staples', 'resource:agriculture.seed'], ['resource:soil.arable-land', 'resource:water.surface-freshwater']),
  resource('resource:bio.livestock', 'Livestock', 'Сельскохозяйственные животные', 'biological', 'livestock', 'stock', 'both', 'Animals kept for food or fiber. This is not a breed inventory.', ['food', 'fiber'], ['resource:food.animal-products'], ['resource:agriculture.feed', 'resource:potable-water']),
  resource('resource:bio.fisheries', 'Fisheries', 'Рыбные ресурсы', 'biological', 'fisheries', 'stock', 'both', 'Aquatic animals taken or raised for food. No catch figure is stored.', ['food'], ['resource:food.animal-products', 'resource:ecosystem.freshwater']),
  resource('resource:bio.pollinators', 'Pollinators', 'Опылители', 'biological', 'pollinators', 'stock', 'both', 'Animals that pollinate crops and wild plants. No population count is stored.', ['crop production', 'ecosystems'], ['resource:bio.crops', 'resource:ecosystem.urban-green']),
  resource('resource:ecosystem.forests', 'Forests', 'Леса', 'ecosystems', 'forests', 'ecosystem', 'both', 'Forest ecosystems as a living system, distinct from timber as a material.', ['water regulation', 'habitat', 'materials'], ['resource:organic.timber', 'resource:water.surface-freshwater']),
  resource('resource:ecosystem.freshwater', 'Freshwater ecosystems', 'Пресноводные экосистемы', 'ecosystems', 'freshwater-ecosystems', 'ecosystem', 'both', 'Rivers, lakes, and wetlands as living systems, distinct from a water-supply account.', ['habitat', 'fisheries', 'water quality'], ['resource:water.surface-freshwater', 'resource:bio.fisheries']),
  resource('resource:ecosystem.urban-green', 'Urban green systems', 'Городские зелёные системы', 'ecosystems', 'urban-green', 'ecosystem', 'both', 'Parks, planted streets, and other vegetated city land.', ['climate relief', 'recreation', 'habitat'], ['resource:soil.urban-land', 'resource:bio.pollinators']),
  resource('resource:ecosystem.soil-biota', 'Soil biota', 'Почвенная биота', 'ecosystems', 'soil-biota', 'ecosystem', 'both', 'The living community in soil that takes part in nutrient and structure processes.', ['soil function', 'agriculture'], ['resource:soil.topsoil', 'resource:bio.crops']),
  resource('resource:information.data', 'Data', 'Данные', 'information', 'data', 'information', 'both', 'Recorded information a city uses to operate. This record stores no dataset.', ['operations', 'health', 'planning'], ['resource:information.computing', 'resource:urban.communications']),
  resource('resource:information.software', 'Software', 'Программное обеспечение', 'information', 'software', 'information', 'both', 'Programs that run city and industrial systems.', ['control', 'planning', 'records'], ['resource:information.computing', 'resource:information.control']),
  resource('resource:information.computing', 'Computing capacity', 'Вычислительная мощность', 'information', 'computing', 'capacity', 'both', 'The ability to process data. No performance figure is stored.', ['control', 'planning', 'communications'], ['resource:information.software'], ['resource:electricity', 'resource:metal.copper']),
  resource('resource:information.control', 'Control systems', 'Системы управления', 'information', 'control', 'infrastructure', 'both', 'Sensors, controllers, and software that operate equipment.', ['energy', 'water', 'production', 'transport'], ['resource:information.software', 'resource:energy.grid', 'resource:urban.water-supply']),
  resource('resource:space.orbital-access', 'Orbital access', 'Доступ на орбиту', 'space', 'orbital-access', 'capacity', 'present', 'The ability to place a payload in Earth orbit. This is a present capability, not a city utility.', ['satellites', 'remote sensing'], ['resource:information.data']),
  resource('resource:space.remote-sensing', 'Remote-sensing data', 'Данные дистанционного зондирования', 'space', 'remote-sensing', 'information', 'both', 'Observations of Earth made from aircraft or orbit and used as information.', ['land monitoring', 'weather', 'planning'], ['resource:information.data', 'resource:space.orbital-access']),
  resource('resource:space.off-world-materials', 'Off-world materials', 'Внеземные материалы', 'space', 'off-world', 'stock', 'future', 'Material located beyond Earth and proposed as a future stock for a technological civilization.', ['future construction', 'future industry'], ['resource:space.orbital-access']),
]

export const builtinResourceIds = new Set(builtinResources.map((record) => record.id))

export function builtinToCard(record: BuiltinResource): CatalogCard {
  return {
    id: record.id,
    kind: 'resource',
    name: record.name,
    nameRu: record.nameRu,
    category: record.category,
    subcategory: record.subcategory,
    summary: record.summary,
    resourceClass: record.resourceClass,
    civilization: record.civilization,
    applications: [...record.applications],
    verification: 'unverified',
    status: 'draft',
    scarcity: 'unknown',
    priority: 'P3',
    createdAt: builtinStamp,
    updatedAt: builtinStamp,
    quantities: [],
    evidence: [],
  }
}

export function builtinCatalogLinks(records: readonly BuiltinResource[] = builtinResources): CatalogLink[] {
  const links: CatalogLink[] = []
  const seen = new Set<string>()
  for (const record of records) {
    for (const other of record.related) {
      const [fromId, toId] = [record.id, other].sort((left, right) => left.localeCompare(right))
      const id = `link:related:${fromId}:${toId}`
      if (seen.has(id)) {
        continue
      }
      seen.add(id)
      links.push({ id, role: 'related', fromId, toId })
    }
    for (const other of record.dependsOn) {
      const id = `link:depends:${record.id}:${other}`
      if (seen.has(id)) {
        continue
      }
      seen.add(id)
      links.push({ id, role: 'depends-on', fromId: record.id, toId: other })
    }
  }
  return links
}
