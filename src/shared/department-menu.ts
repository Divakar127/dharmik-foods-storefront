import { shoppingDepartments, shoppingDepartmentFor, shoppingHref } from "./taxonomy";

export type DepartmentMenuColumn = { title:string; href?:string; links:{label:string;href:string}[] };
function column(title:string, categories:string[]):DepartmentMenuColumn {
  return {title,links:categories.map(category=>({label:category,href:shoppingHref(shoppingDepartmentFor(category)!.id,category)}))};
}
export const departmentMenus = [
  {id:"fresh",label:"Fresh & chilled",columns:[
    column("Fresh produce",["Fruits","Vegetables"]),
    column("Dairy & fresh bakery",["Milk & dairy","Fresh bakery"])
  ]},
  {id:"pantry",label:"Pantry & drinks",columns:[
    column("Everyday staples",["Groceries","Sugar"]),
    column("Spices & condiments",["Spices","Pickles, jams & sauces"]),
    column("Nuts, seeds & dry fruits",["Dry fruits, nuts & seeds"]),
    column("Cooking oils & ghee",["Oils & ghee"]),
    column("Bakery & sweet treats",["Bakery","Confectionery"]),
    column("Drinks",["Beverages"]),
    column("World food",["Global foods"])
  ]},
  {id:"easy-meals",label:"Easy meals",columns:[
    column("Ready to prepare",["Ready to cook & fry"]),
    column("From the freezer",["Frozen foods"]),
    column("Eggs & dried fish",["Eggs & dried fish"]),
    column("In-store counter",["Live counter"])
  ]},
  {id:"wellness",label:"Wellness",columns:[
    column("Health essentials",["Health care"]),
    column("Traditional wellness",["Ayurvedic"])
  ]},
  {id:"beauty",label:"Beauty & baby",columns:[
    column("Beauty",["Beauty care"]),
    column("Everyday personal care",["Personal care"]),
    column("For little ones",["Baby care"])
  ]},
  {id:"home",label:"Home & living",columns:[
    column("Cleaning & home care",["Home care"]),
    column("Kitchen & cookware",["Kitchen vessels"]),
    column("Pooja essentials",["Pooja essentials"]),
    column("Pets",["Pet care"]),
    column("Plants & garden",["Nursery"])
  ]}
];
export const allDepartmentColumns:DepartmentMenuColumn[] = shoppingDepartments.map(group=>({title:group.name,href:shoppingHref(group.id),links:group.categories.map(category=>({label:category,href:shoppingHref(group.id,category)}))}));
