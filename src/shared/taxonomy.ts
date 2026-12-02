import taxonomy from "./catalog-taxonomy.json";
import type { IconName } from "../components/icons";

export const categoryGroups = taxonomy.departments;
export const departments = categoryGroups.map(group=>group.name);
export const categoryEntries = categoryGroups.flatMap(group=>group.categories);
export const categories = categoryEntries.map(category=>category.name);
export const normalizeCategory = (value:string) => (taxonomy.legacy_aliases as Record<string,string>)[value] || value;
export const departmentFor = (category:string) => categoryGroups.find(group=>group.categories.some(item=>item.name===normalizeCategory(category)))?.name || "";
export const isFoodCategory = (category:string) => departmentFor(category)==="Food";
export const categoryIcon = (category:string):IconName => (categoryEntries.find(item=>item.name===normalizeCategory(category))?.icon||"grid") as IconName;
export const featuredCategories = ["Fruits","Vegetables","Groceries","Dry fruits, nuts & seeds","Health care","Beverages","Personal care","Home care","Beauty care","Baby care","Pet care","Kitchen vessels"];

// Shopping navigation is intentionally separate from warehouse validation groups.
export const shoppingDepartments = taxonomy.shopping_departments;
export const shoppingDepartment = (id:string) => shoppingDepartments.find(group=>group.id===id);
export const shoppingDepartmentFor = (category:string) => shoppingDepartments.find(group=>group.categories.includes(normalizeCategory(category)));
export const shoppingHref = (id:string, category="") => `/products?${new URLSearchParams({aisle:id,...(category?{category}:{})})}`;
export const featuredDepartments = ["fresh","pantry","wellness","beauty","home","baby"];
