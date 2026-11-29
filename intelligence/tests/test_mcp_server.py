"""Teste de listagem e integridade das ferramentas expostas pelo MCP Server."""
import inspect
import pytest
from services.mcp_server.server import mcp


@pytest.mark.asyncio
async def test_mcp_tools_listadas():
    """Garante que todas as 6 tools obrigatórias do MCP estejam registradas."""
    if hasattr(mcp, "list_tools"):
        res = mcp.list_tools()
        if inspect.isawaitable(res):
            tools = await res
        else:
            tools = res
    elif hasattr(mcp, "_tool_manager"):
        tools = mcp._tool_manager.list_tools()
    else:
        tools = []
        
    nomes_tools = [t.name if hasattr(t, "name") else t.get("name") for t in tools]
    
    assert "osint_username_lookup" in nomes_tools
    assert "osint_email_footprint" in nomes_tools
    assert "osint_spiderfoot_scan" in nomes_tools
    assert "osint_web_dork" in nomes_tools
    assert "br_compliance_check" in nomes_tools
    assert "br_generate_full_dossier" in nomes_tools
