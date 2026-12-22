import {createFileRoute} from '@tanstack/react-router'
import PurchasesPage from "../components/purchases/purchases-page.tsx";
import {validatePurchasesSearch} from "../components/sources/source-query.ts";

export const Route = createFileRoute('/purchases')({
    validateSearch: validatePurchasesSearch,
    component: Purchases,
})

function Purchases() {
    return <PurchasesPage/>;
}